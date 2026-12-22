// Search acceptance: set BASE for dev server, or OFFLINE=1 for the built frontend.
import { chromium } from "playwright";
import { mkdirSync, existsSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";
const offline = process.env.OFFLINE === "1";
const base = offline ? "http://guestra.test" : process.env.BASE ?? "http://127.0.0.1:5173";
const out = "qa-shots/phase-17"; mkdirSync(out,{recursive:true});
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] } : {});
let checks=0; const errors=[];
const must = (ok,msg) => { checks++; if(!ok) throw new Error(msg); };
// The query lives in the URL, so the field follows a moment after the click.
const holds = async (input,value) => { for(let i=0;i<60;i++){ if(await input.inputValue()===value) return true; await new Promise(r=>setTimeout(r,50)); } return false; };
try {
 // Sizes do not depend on each other: three at a time.
 const sizes=[[360,800,false],[390,844,false],[768,900,false],[1024,900,false],[1440,900,false],[390,844,true]];
 const one=async([width,height,dark])=>{
  const tag=width+(dark?"-dark":"");
  const ctx=await browser.newContext({ viewport:{width,height}, reducedMotion:"reduce", colorScheme:dark?"dark":"light", locale:"ru-RU" });
  await ctx.addInitScript(({dark})=>{localStorage.setItem("guestra-first-open","1");localStorage.setItem("guestra-appearance",JSON.stringify({theme:dark?"dark":"light",mask:"ice"}));},{dark});
  if(offline) await ctx.route("**/*", async route=>{
    const url=new URL(route.request().url()); if(url.origin!==base) return route.abort();
    const root=resolve("dist"); const path=resolve(root,"."+decodeURIComponent(url.pathname));
    if(path.startsWith(root+sep)&&existsSync(path)&&statSync(path).isFile()) return route.fulfill({path});
    return route.request().isNavigationRequest()?route.fulfill({path:resolve(root,"index.html")}):route.fulfill({status:404,body:"Not found"});
  });
  const page=await ctx.newPage(); page.on("pageerror",e=>errors.push(tag+": "+e.message));
  const shot=async (name)=>{await page.waitForTimeout(300); await page.screenshot({path:out+"/"+name+"-"+tag+".png"});};
  const noOverflow=async()=>must(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow "+tag);
  await page.goto(base+"/talent",{waitUntil:"domcontentloaded"});
  const input=page.getByRole("searchbox",{name:"Поиск по вакансиям"});
  await input.waitFor({timeout:20000}); await shot("idle"); await noOverflow();
  await input.click(); await input.pressSequentially("работа с жильём в Бурабае",{delay:15});
  await page.waitForTimeout(300); must(await input.inputValue()==="работа с жильём в Бурабае","fast typing keeps every letter "+tag);
  await input.fill("стажировка в Астане"); await page.locator("p",{hasText:"Учитываю:"}).filter({hasText:/астана/i}).waitFor();
  let results=page.getByRole("region",{name:"Результаты поиска"});
  await results.waitFor();
  let links=results.locator("li a[href^='/talent/vacancy/']");
  must(await links.count()>0,"internship search "+tag);
  must((await links.allTextContents()).every(t=>t.includes("Астана")&&t.includes("Стажировка")),"matched both conditions "+tag);
  await shot("results"); await noOverflow();
  if(width===390&&!dark){
    await links.first().click(); await page.waitForURL(/\/talent\/vacancy\//);
    await page.getByRole("link",{name:"Результаты поиска"}).click();
    await input.waitFor(); must(await holds(input,"стажировка в Астане"),"return preserves query");
    await page.reload(); await input.waitFor(); must(await holds(input,"стажировка в Астане"),"reload preserves query");
  }
  await input.fill("работа с жильём и питанием в Бурабае"); await page.locator("p",{hasText:"Учитываю:"}).filter({hasText:/проживание/i}).waitFor(); // results of the new query, not the previous one
  await results.waitFor(); must(await links.count()>0,"multi-condition query "+tag);
  must((await links.allTextContents()).every(t=>t.includes("Бурабай")&&t.includes("Жильё")),"housing and city "+tag);
  await input.fill("космонавт в Астане"); await page.getByText("Ничего не нашлось",{exact:true}).waitFor(); await shot("empty"); await noOverflow();
  must(await links.count()===0,"no fabricated results "+tag);
  await page.getByRole("button",{name:"Показать все вакансии"}).click(); await input.waitFor(); must(await holds(input,""),"reset query "+tag);
  const wide=width>=1024;
  if(wide){
    await page.getByRole("button",{name:"Город",exact:true}).click(); await page.getByRole("radio",{name:"Бурабай"}).click();
    await page.getByRole("button",{name:"Город: Бурабай"}).waitFor({timeout:5000}); must(true,"city stays on the pill "+tag);
    await page.getByRole("button",{name:/^Фильтры/}).click(); await page.getByRole("dialog").getByRole("button",{name:"С проживанием",exact:true}).click();
    await page.getByRole("dialog").getByRole("button",{name:/^Показать/}).click(); await page.getByRole("dialog").waitFor({state:"hidden"});
    await links.nth(1).waitFor(); await shot("filters");
    // список слева, вакансия справа: выбор не уводит со страницы
    const t=(await links.nth(1).locator("span span").first().innerText()).trim(); await links.nth(1).click();
    must(await results.getByRole("article",{name:t}).waitFor({timeout:4000}).then(()=>true,()=>false),"preview opens next to the list "+tag);
    must(page.url().includes("tab=all"),"still on the search page "+tag);
  } else {
    await page.getByRole("button",{name:"Фильтры",exact:true}).click(); const sheet=page.getByRole("dialog");
    await sheet.getByRole("radio",{name:"Бурабай"}).click(); await sheet.getByRole("button",{name:"С проживанием",exact:true}).click(); await shot("filters");
    await sheet.getByRole("button",{name:/^Показать \d+ ваканси/}).click(); await sheet.waitFor({state:"hidden"});
  }
  await noOverflow(); must(await links.count()>0&&(await links.allTextContents()).every(t=>t.includes("Бурабай")&&t.includes("Жильё")),"advanced filters "+tag);
  await page.getByRole("button",{name:"Сохранить поиск"}).click();
  must(await page.getByRole("list",{name:"Сохранённые поиски"}).getByText("Бурабай, с проживанием").waitFor({timeout:4000}).then(()=>true,()=>false),"search saved "+tag);
  await page.getByLabel("Порядок").selectOption("pay"); await page.waitForTimeout(150);
  const top=(await links.allTextContents()).map(t=>Number(/–(\d+) тыс/.exec(t)?.[1])); must(top.every((x,i)=>!i||top[i-1]>=x),"sorted by pay "+tag+" "+top);
  if(wide) await page.getByRole("button",{name:"Убрать фильтры"}).click();
  else { await page.getByRole("button",{name:/^Фильтры/}).click(); await page.getByRole("dialog").getByRole("button",{name:"Убрать",exact:true}).click(); await page.getByRole("dialog").getByRole("button",{name:/^Показать/}).click(); await page.getByRole("dialog").waitFor({state:"hidden"}); }
  await input.fill("Стажировка"); await page.waitForTimeout(200);
  await page.getByRole("button",{name:"Очистить поиск"}).click(); must(await holds(input,""),"clear button "+tag);
  await ctx.close();
 };
 for(let i=0;i<sizes.length;i+=3) await Promise.all(sizes.slice(i,i+3).map(one));
} finally { await browser.close(); console.log("Checks: "+checks+"; page errors: "+errors.length); if(errors.length){console.error(errors);process.exitCode=1;} }

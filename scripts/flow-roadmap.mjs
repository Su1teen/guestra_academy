import { chromium } from "playwright";
import { mkdirSync, existsSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";
const offline=process.env.OFFLINE === "1";
const BASE=offline ? "http://guestra.test" : process.env.BASE ?? "http://127.0.0.1:5174";
const out="qa-shots/phase-16"; mkdirSync(out,{recursive:true});
const browser=await chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH, args:["--no-sandbox"]}: {});
let checks=0; let errors=[];
const must=(ok,msg)=>{checks++;if(!ok)throw new Error(msg);};
try {
for(const width of [390,1440]){
 const c=await browser.newContext({viewport:{width,height:width===390?844:900},reducedMotion:"reduce",locale:"ru-RU"});
 await c.addInitScript(()=>localStorage.setItem("guestra-first-open","1"));
 if(offline) await c.route("**/*",async route=>{
   const url=new URL(route.request().url());
   if(url.origin!==BASE) return route.abort();
   const root=resolve("dist"); const path=resolve(root,"."+decodeURIComponent(url.pathname));
   if(path.startsWith(root+sep)&&existsSync(path)&&statSync(path).isFile()) return route.fulfill({path});
   return route.request().isNavigationRequest()?route.fulfill({path:resolve(root,"index.html")}):route.fulfill({status:404,body:"Not found"});
 });
 const p=await c.newPage();
 p.on("pageerror",e=>errors.push(width+": "+e.message));
 const goto=async path=>{await p.goto(BASE+path,{waitUntil:"domcontentloaded"}); await p.locator("main h1,main h2").first().waitFor({timeout:20000});};
 const shot=async name=>{await p.waitForTimeout(350);await p.screenshot({path:out+"/"+name+"-"+width+".png"});};
 await goto("/");
 await p.getByRole("heading",{name:"Для тебя",exact:true}).waitFor();
 must(await p.getByText("Мой ритм и друзья",{exact:true}).isVisible(),"home rhythm");
 await shot("home");
 await goto("/learning");
 await p.getByRole("navigation",{name:"Разделы учёбы"}).waitFor();
 await shot("learning");
 await p.getByRole("navigation",{name:"Разделы учёбы"}).getByRole("link",{name:"Практика"}).click();
 await p.waitForURL(/view=practice/);
 await p.getByText("Реальные ситуации смены. Ошибаться здесь можно.",{exact:true}).waitFor();
 must(await p.getByText("Реальные ситуации смены. Ошибаться здесь можно.",{exact:true}).isVisible(),"practice embedded");
 await p.getByRole("navigation",{name:"Разделы учёбы"}).getByRole("link",{name:"Проверки"}).click(); await p.waitForURL(/view=checks/);
 await p.getByText("Проверки знаний и экзамены для получения сертификатов.").waitFor();
 must(await p.getByText("Проверки знаний и экзамены для получения сертификатов.").isVisible(),"checks embedded");
 await goto("/path/role"); await p.getByRole("button",{name:/Coach знает о тебе/}).click();
 const d=p.getByRole("dialog",{name:"Что знает Coach"});
 await d.getByLabel("Интересы").fill("Путешествия, языки");
 await d.getByRole("button",{name:"Подработка"}).click();
 await d.getByRole("button",{name:"Сохранить изменения"}).click();
 await p.reload(); await p.getByRole("button",{name:/Coach знает о тебе/}).click();
 must((await d.getByLabel("Интересы").inputValue()).includes("Путешествия"),"portrait persists"); await shot("memory"); await p.keyboard.press("Escape");
 await goto("/guide?ask="+encodeURIComponent("Что ты знаешь обо мне?"));
 await p.waitForURL(/\/guide\/g-/);
 await p.getByText(/Вот что у меня есть из твоих ответов/).waitFor();
 must((await p.locator("main").innerText()).includes("Путешествия"),"coach sees edits");
 await goto("/learning/lesson/L03");
 await p.getByRole("region",{name:"Coach по этому уроку"}).waitFor();
 await shot("lesson");
 await p.getByRole("link",{name:"Главное за минуту"}).click();
 await p.waitForURL(/\/guide\/g-/);
 await p.getByText("Коротко о материале",{exact:true}).waitFor();
 must(await p.locator("main a[href='/learning/lesson/L03']").count()>0,"lesson source link");
 await goto("/learning/lesson/L02");
 const check=p.getByRole("region",{name:"Проверь себя"});
 await check.getByRole("checkbox").first().check();
 await check.getByRole("button",{name:"Проверить ответ"}).click();
 await check.getByRole("button",{name:/Следующий вопрос|Посмотреть итог/}).waitFor();
 await shot("self-check");
 await p.reload(); await check.waitFor();
 must(await check.getByText("2 / 2",{exact:true}).isVisible() || await check.getByText(/^2 \/ 3$/).isVisible() || await check.getByText(/из \d верно/).isVisible(),"self check resumes");
 await goto("/learning/lesson/L01");
 const orb=p.getByRole("button",{name:"Coach: открыть чат"}).last();
 await orb.click(); const chat=p.getByRole("dialog",{name:"Coach"});
 await chat.getByLabel("Вопрос Coach").fill("Коротко о материале"); await chat.getByLabel("Вопрос Coach").press("Enter");
 await chat.getByText("Коротко о материале",{exact:true}).waitFor();
 await chat.getByRole("link",{name:"Открыть чат"}).click(); await p.waitForURL(/\/guide\/g-/);
 await p.getByText("Коротко о материале",{exact:true}).first().waitFor({timeout:8000}); must(true,"quick chat shared");
 await goto("/skills/materials"); await p.getByLabel("Выбрать файл").setInputFiles({name:"resume.pdf",mimeType:"application/pdf",buffer:Buffer.from("fake test file")});
 await p.getByRole("button",{name:"Добавить в список"}).click(); await p.getByText("resume.pdf",{exact:true}).waitFor();
 await p.reload(); await p.getByText("resume.pdf",{exact:true}).waitFor(); await shot("materials");
 await p.getByRole("button",{name:"Удалить resume.pdf"}).click();
 must(await p.getByText("resume.pdf",{exact:true}).count()===0,"material remove");
 // All routes: check body width, and the page's primary heading.
 for(const route of ["/","/path/role","/learning","/learning?view=practice","/learning?view=checks","/talent","/skills","/progress","/friends","/rhythm","/guide"]){
  await goto(route); must(await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+2),"horizontal overflow "+route+" @"+width);
 }
 await c.close();
}
} finally { await browser.close(); console.log("Checks: "+checks+"; page errors: "+errors.length); if(errors.length) {console.error(errors); process.exitCode=1;} }

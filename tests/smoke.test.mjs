import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import workerApp from "../worker/src/index.js";
const html=readFileSync("index.html","utf8");
const features=readFileSync("features.js","utf8");
const worker=readFileSync("worker/src/index.js","utf8");
const sw=readFileSync("sw.js","utf8");
test("main app shell includes core study views",()=>{
  for(const id of ["home","subjects","tasks","planner","focus","quiz","settings"]) assert.match(html,new RegExp('id="'+id+'"'));
});
test("extended modules are loaded and expose requested workflows",()=>{
  assert.match(html,/src="features\.js"/);
  for(const feature of ["timetable","library","tutor","mastery","integrations","moodleApiSync","gradeAnswer","enableReminders"]) assert.ok(features.includes(feature),feature);
});
test("worker exposes AI, answer feedback, timetable extraction and Moodle routes",()=>{
  for(const route of ["/api/chat","/api/grade-answer","/api/timetable-extract","/api/moodle-sync"]) assert.ok(worker.includes(route),route);
});
test("frontend does not contain real provider credentials",()=>{
  assert.doesNotMatch(html+features,/AIza[0-9A-Za-z_-]{20,}|gsk_[0-9A-Za-z]{20,}|sk-or-v1-[0-9a-f]{20,}/);
});

test("worker protects configured API routes and supports expanded Moodle modules",()=>{
  assert.match(worker,/APP_ACCESS_KEY/);
  assert.match(worker,/X-App-Key/);
  for(const fn of ["core_enrol_get_users_courses","gradereport_user_get_grade_items","mod_quiz_get_user_attempts","mod_assign_get_submission_status","mod_forum_get_forum_discussions","core_course_get_contents"]) assert.ok(worker.includes(fn),fn);
  assert.equal(worker.split('url.pathname === "/api/grade-answer"').length-1,1);
});

test("PDF import and Moodle-aware tutor are wired into the frontend",()=>{
  assert.match(html,/pdf\.js\/3\.11\.174/);
  assert.ok(features.includes("extractPdfText"));
  assert.ok(features.includes("moodle:x.moodleData||null"));
  assert.ok(features.includes("thapar-ai-usage-count"));
});

test("Worker health is public but protected API routes fail closed",async()=>{
  const health=await workerApp.fetch(new Request("https://worker.test/health"),{});
  assert.equal(health.status,200);
  const missing=await workerApp.fetch(new Request("https://worker.test/api/moodle-sync",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"}),{});
  assert.equal(missing.status,503);
  const wrong=await workerApp.fetch(new Request("https://worker.test/api/moodle-sync",{method:"POST",headers:{"Content-Type":"application/json","X-App-Key":"wrong"},body:"{}"}),{APP_ACCESS_KEY:"correct"});
  assert.equal(wrong.status,401);
  const correct=await workerApp.fetch(new Request("https://worker.test/api/moodle-sync",{method:"POST",headers:{"Content-Type":"application/json","X-App-Key":"correct"},body:"{}"}),{APP_ACCESS_KEY:"correct"});
  assert.equal(correct.status,400);
});

test("Office extraction and interactive narrated lessons are present",()=>{
  assert.match(html,/mammoth\.browser\.min\.js/);
  assert.match(html,/jszip\/3\.10\.1/);
  assert.match(html,/tesseract\.js@5\.1\.1/);
  assert.ok(features.includes("mammoth.extractRawText"));
  assert.ok(features.includes("JSZip.loadAsync"));
  assert.ok(features.includes("Tesseract.recognize"));
  assert.ok(features.includes("speechSynthesis.speak"));
  assert.ok(features.includes("'/api/lesson'"));
  assert.ok(worker.includes('url.pathname === "/api/lesson"'));
});

test("Moodle sync exposes announcements and robust quiz response handling",()=>{
  assert.ok(worker.includes("announcements"));
  assert.ok(worker.includes("const quizList=Array.isArray(quizzes)?quizzes:(quizzes?.quizzes||[])"));
});
test("background reminders use IndexedDB and periodic sync",()=>{
  assert.match(html,/study-os-reminders/);
  assert.ok(html.includes("mirrorTasksForWorker"));
  assert.ok(sw.includes('event.tag==="study-os-deadlines"'));
  assert.ok(sw.includes("showNotification"));
});
test("lesson interaction persists progress and can evaluate recall answers",()=>{
  assert.ok(features.includes("x.lastLesson=activeLesson"));
  assert.ok(features.includes("checkLessonAnswer"));
  assert.ok(features.includes("speechSynthesis.speak"));
});

test("Worker handles malformed requests and unknown endpoints safely",async()=>{
  const headers={"Content-Type":"application/json","X-App-Key":"correct"};
  const malformed=await workerApp.fetch(new Request("https://worker.test/api/chat",{method:"POST",headers,body:"not-json"}),{APP_ACCESS_KEY:"correct"});
  assert.equal(malformed.status,400);
  const unknown=await workerApp.fetch(new Request("https://worker.test/api/not-a-route",{method:"POST",headers,body:"{}"}),{APP_ACCESS_KEY:"correct"});
  assert.equal(unknown.status,404);
  const getApi=await workerApp.fetch(new Request("https://worker.test/api/chat",{method:"GET",headers}),{APP_ACCESS_KEY:"correct"});
  assert.equal(getApi.status,405);
});

test("Worker validates timetable extraction input and requires a per-user Moodle token",async()=>{
  const headers={"Content-Type":"application/json","X-App-Key":"correct"};
  const noFile=await workerApp.fetch(new Request("https://worker.test/api/timetable-extract",{method:"POST",headers,body:"{}"}),{APP_ACCESS_KEY:"correct"});
  assert.equal(noFile.status,400);
  const noMoodle=await workerApp.fetch(new Request("https://worker.test/api/moodle-sync",{method:"POST",headers,body:"{}"}),{APP_ACCESS_KEY:"correct"});
  assert.equal(noMoodle.status,400);
  const noProvider=await workerApp.fetch(new Request("https://worker.test/api/lesson",{method:"POST",headers,body:JSON.stringify({topic:"Binary trees"})}),{APP_ACCESS_KEY:"correct"});
  assert.equal(noProvider.status,503);
});

test("Worker preflight advertises only the required app headers and methods",async()=>{
  const response=await workerApp.fetch(new Request("https://worker.test/api/chat",{method:"OPTIONS"}),{});
  assert.equal(response.status,200);
  assert.match(response.headers.get("Access-Control-Allow-Headers"),/X-App-Key/);
  assert.match(response.headers.get("Access-Control-Allow-Methods"),/POST/);
});

test("answer practice upload accepts the same document formats it can extract",()=>{
  assert.ok(features.includes('.txt,.md,.pdf,.docx,.pptx,.png,.jpg,.jpeg,.webp'));
  assert.ok(features.includes("$('#answerText').value=await extractMaterial(f)"));
});

test("Worker handles malformed JSON, unsupported methods, and unknown routes safely",async()=>{
  const headers={"Content-Type":"application/json","X-App-Key":"correct"};
  const malformed=await workerApp.fetch(new Request("https://worker.test/api/chat",{method:"POST",headers,body:"not-json"}),{APP_ACCESS_KEY:"correct"});
  assert.equal(malformed.status,400);
  const unknown=await workerApp.fetch(new Request("https://worker.test/api/not-a-route",{method:"POST",headers,body:"{}"}),{APP_ACCESS_KEY:"correct"});
  assert.equal(unknown.status,404);
  const unsupported=await workerApp.fetch(new Request("https://worker.test/api/chat",{method:"GET",headers}),{APP_ACCESS_KEY:"correct"});
  assert.equal(unsupported.status,405);
});

test("Worker validates timetable input and validates integrations when unconfigured",async()=>{
  const headers={"Content-Type":"application/json","X-App-Key":"correct"};
  const noFile=await workerApp.fetch(new Request("https://worker.test/api/timetable-extract",{method:"POST",headers,body:"{}"}),{APP_ACCESS_KEY:"correct"});
  assert.equal(noFile.status,400);
  const noMoodle=await workerApp.fetch(new Request("https://worker.test/api/moodle-sync",{method:"POST",headers,body:"{}"}),{APP_ACCESS_KEY:"correct"});
  assert.equal(noMoodle.status,400);
  const noProvider=await workerApp.fetch(new Request("https://worker.test/api/lesson",{method:"POST",headers,body:JSON.stringify({topic:"Binary trees"})}),{APP_ACCESS_KEY:"correct"});
  assert.equal(noProvider.status,503);
});

test("Worker preflight supports app authentication header",async()=>{
  const response=await workerApp.fetch(new Request("https://worker.test/api/chat",{method:"OPTIONS"}),{});
  assert.equal(response.status,200);
  assert.match(response.headers.get("Access-Control-Allow-Headers"),/X-App-Key/);
  assert.match(response.headers.get("Access-Control-Allow-Methods"),/POST/);
});

test("core state recovers from corrupted storage and backup imports validate collection shapes",()=>{
  assert.ok(html.includes("function readStoredState()"));
  assert.ok(html.includes("catch{return {...blank}}"));
  assert.ok(html.includes("Invalid backup structure"));
  assert.ok(html.includes("Invalid '+key+' data"));
  assert.ok(html.includes("appAccessKey:'',moodleCalendar:''"));
});

test("extended modules recover from malformed local storage",()=>{
  assert.ok(features.includes("function readExtendedState()"));
  assert.ok(features.includes("catch{return {...D}}"));
});

test("stored workspace collections are normalized when local data has invalid shapes",()=>{
  assert.ok(html.includes("for(const key of Object.keys(blank))if(!Array.isArray(state[key]))state[key]=[]"));
  assert.ok(features.includes("for(const key of ['timetable','materials','messages','sync'])if(!Array.isArray(state[key]))state[key]=[]"));
  assert.ok(features.includes("state.mastery={};"));
  assert.ok(features.includes("state.settings=state.settings&&typeof state.settings==='object'&&!Array.isArray(state.settings)?"));
});

test("Worker rejects malformed AI payload shapes and oversized content before provider calls",async()=>{
  const headers={"Content-Type":"application/json","X-App-Key":"correct"};
  const call=(path,body)=>workerApp.fetch(new Request("https://worker.test"+path,{method:"POST",headers,body:JSON.stringify(body)}),{APP_ACCESS_KEY:"correct"});
  assert.equal((await call("/api/chat",{message:""})).status,400);
  assert.equal((await call("/api/chat",{message:"hello",context:{title:"bad"}})).status,400);
  assert.equal((await call("/api/grade-answer",{answer:""})).status,400);
  assert.equal((await call("/api/lesson",{topic:""})).status,400);
  assert.equal((await call("/api/timetable-extract",{data:"abc",mime:"text/plain"})).status,400);
  assert.equal((await call("/api/chat",{message:"x".repeat(12001)})).status,413);
  assert.equal((await call("/api/lesson",{topic:"Graphs",context:[{title:"notes",text:"x".repeat(100)}]})).status,503);
});

test("Moodle API uses a per-student token and rejects non-Thapar endpoints before network access",async()=>{
  const headers={"Content-Type":"application/json","X-App-Key":"correct"};
  const call=body=>workerApp.fetch(new Request("https://worker.test/api/moodle-sync",{method:"POST",headers,body:JSON.stringify(body)}),{APP_ACCESS_KEY:"correct"});
  assert.equal((await call({})).status,400);
  assert.equal((await call({siteUrl:"http://lms.thapar.edu/moodle",token:"abc123"})).status,400);
  assert.equal((await call({siteUrl:"https://attacker.example/moodle",token:"abc123"})).status,400);
  assert.equal((await call({siteUrl:"https://user@lms.thapar.edu/moodle",token:"abc123"})).status,400);
});
test("Moodle token is session-only in the frontend and never described as a Worker-wide secret",()=>{
  assert.ok(features.includes("sessionStorage.setItem('thapar-moodle-token'"));
  assert.ok(features.includes('id="moodleToken"'));
  assert.doesNotMatch(features,/MOODLE_BASE_URL and MOODLE_TOKEN configured as Cloudflare Worker secrets/);
});


test("every local HTML asset reference resolves inside the repository",()=>{
  const refs=[...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map(match=>match[1]);
  const local=refs.filter(ref=>!/^([a-z]+:|\/\/|#|data:)/i.test(ref));
  for(const ref of local){
    const path=ref.split(/[?#]/)[0];
    assert.ok(existsSync(path),"Missing local asset: "+path);
  }
});

test("PWA manifest is valid and required offline assets exist",()=>{
  const manifest=JSON.parse(readFileSync("manifest.webmanifest","utf8"));
  assert.equal(manifest.name,"Thapar Study OS");
  assert.equal(manifest.display,"standalone");
  assert.ok(manifest.start_url);
  assert.ok(existsSync("sw.js"));
  assert.ok(existsSync("features.js"));
});

test("course workspace groups learning navigation and exposes subject-specific views",()=>{
  assert.ok(features.includes("querySelectorAll('details')"));
  assert.ok(features.includes("textContent.trim()===group"));
  assert.match(html,/data-open-sub/);
  assert.match(html,/subjectDetailGrid/);
  assert.ok(html.includes("materials=(ext.materials||[]).filter(m=>m.subjectId===sub.id||m.subjectName===sub.name)"));
  assert.ok(html.includes("course-grid"));
});

test("dashboard uses near-term priorities and course shortcuts without obsolete quick-add controls",()=>{
  assert.ok(html.includes("homeCourses"));
  assert.ok(html.includes("horizon.setDate(horizon.getDate()+3)"));
  assert.ok(!html.includes("$('#quickTask').onsubmit"));
  assert.ok(!html.includes("$('#quickSubject').innerHTML"));
  assert.ok(html.includes("subject-detail"));
  assert.ok(!html.includes("</nav></nav>"));
});

test("extended navigation reuses existing buttons instead of duplicating them",()=>{
  assert.match(features,/let b=nav\.querySelector\('button\[data-view=/);
  assert.match(features,/if\(!b\)\{/);
  assert.match(html,/display:flex;flex-direction:column;gap:6px/);
  assert.ok(html.includes(".nav{position:static;min-height:0;border-right:0;border-bottom:1px solid var(--line);padding:0 0 12px;margin-bottom:18px;display:flex;flex-direction:column;gap:6px}"));
});

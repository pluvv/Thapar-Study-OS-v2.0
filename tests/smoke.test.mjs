import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const html=readFileSync("index.html","utf8");
const features=readFileSync("features.js","utf8");
const worker=readFileSync("worker/src/index.js","utf8");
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

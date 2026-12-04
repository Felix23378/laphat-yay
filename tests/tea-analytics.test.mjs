import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../js/tea-analytics.js", import.meta.url));
const { teaAnalytics } = await import("data:text/javascript;base64," + source.toString("base64"));

const live = new URL("https://felix23378.github.io/laphat-yay/?d=should-not-leave-page&tracking=private");
const fakeId = "12345678-abcd-1234-abcd-123456789abc";
const route = { mode:"resource", analyticsKey:"aiagentguide2026", resource:{downloadUrl:"https://example.org/private", phone:"private-number"} };
function setup(overrides = {}) {
  const calls = [];
  const tracker = teaAnalytics({ location: live, navigator: {}, websiteId: fakeId, fetch: (url, opts) => { calls.push({ url, opts }); }, ...overrides });
  return { tracker, calls };
}

{
  const { tracker, calls } = setup();
  assert.equal(tracker.start({ mode:"invalid" }), false);
  tracker.track("file_click");
  assert.equal(calls.length, 0);
  assert.equal(tracker.start(route), true);
  assert.equal(tracker.start(route), false);
  tracker.track("tea_qr_open");
  tracker.track("tea_done_clicked");
  tracker.track("file_click");
  tracker.track("file_click");
  tracker.track("unapproved");
  assert.equal(calls.length, 4);
  const payloads = calls.map(({url, opts}) => {
    assert.equal(url, "https://gateway.umami.is/api/send");
    assert.equal(opts.method, "POST");
    assert.equal(opts.credentials, "omit");
    assert.equal(opts.referrerPolicy, "no-referrer");
    assert.equal(opts.keepalive, true);
    assert.doesNotMatch(opts.body, /should-not-leave|private|example.org|downloadUrl|phone/);
    return JSON.parse(opts.body).payload;
  });
  assert.equal(payloads[0].url, "/laphat-yay/resource/aiagentguide2026");
  assert.equal(payloads[0].name, undefined);
  assert.deepEqual(payloads.slice(1).map(p => p.name), ["tea_qr_open", "tea_done_clicked", "file_click"]);
  assert.deepEqual(payloads[3].data, {resource:"aiagentguide2026"});
}
{
  const { tracker, calls } = setup();
  assert.equal(tracker.start({...route,analyticsKey:"a?d=secret"}), false);
  assert.equal(tracker.start({...route,analyticsKey:"generated-links"}), true);
  tracker.track("website_click");
  assert.equal(JSON.parse(calls[1].opts.body).payload.data.resource, "generated-links");
}
for(const config of [{ websiteId:"" }, { navigator:{ doNotTrack:"1" } }, { navigator:{ globalPrivacyControl:true } }, { location:new URL("https://example.org/laphat-yay/") }, { location:new URL("https://felix23378.github.io/another/") }]){
  const { tracker, calls } = setup(config);
  assert.equal(tracker.start(route), false);
  tracker.track("file_click");
  assert.equal(calls.length, 0);
}
{
  const { tracker } = setup({fetch:()=>Promise.reject(Error("offline"))});
  assert.equal(tracker.start(route), true);
  assert.doesNotThrow(()=>tracker.track("file_click"));
}
console.log("Tea Link analytics tests passed.");

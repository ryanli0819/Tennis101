/* The published pages stay locked down (Ryan, Dec 19). Run from the project folder:
   /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc tests/security.jsc.js */
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; print("FAIL " + m); } };
const PAGES = ["index.html", "presentation/index.html", "presentation/sql-explorer.html", "agents/dashboard.html", "src/serve/motion/viewer.html", "versions/index.html", "datasets/serves/viewer.html"];
for (const f of PAGES) {
  const s = read(f), csp = (/http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(s) || [])[1] || "", rule = k => (csp.split(";").map(v => v.trim()).find(v => v.startsWith(k + " ")) || "");
  ok(csp, f + ": no security policy");
  for (const [k, v] of [["default-src", "'self'"], ["script-src-attr", "'none'"], ["object-src", "'none'"], ["frame-src", "'none'"], ["base-uri", "'none'"], ["form-action", "'none'"]]) ok(rule(k) === k + " " + v, f + ": " + k);
  ok(!/\*|'unsafe-eval'|http:/.test(csp), f + ": the policy has a hole");
  ok(s.indexOf("Content-Security-Policy") < s.indexOf("<script"), f + ": a script runs before the policy");
  for (const m of s.matchAll(/<script[^>]*\ssrc="(https?:)?\/\/[^>]*>/g)) ok(/integrity="sha(256|384|512)-/.test(m[0]) && m[0].includes('src="https://'), f + ": outside code without a fingerprint");
  ok(!/<[a-z][^>]*\son[a-z]+\s*=\s*["']/i.test(s.replace(/<script[\s\S]*?<\/script>/g, "")), f + ": an inline handler");
}
const sh = read("install.sh"), ps = read("install.ps1");
ok(sh.includes('--proto "=https"') && /sh -c 'curl --proto "\$PROTO"/.test(sh), "install.sh may leave https"); ok(ps.includes("only downloads over https"), "install.ps1 may leave https");
ok(/TEST_KEYS = \/\^\(localhost\|127/.test(read("index.html")), "test keys outside localhost");
print(bad ? bad + " FAILED of " + n : "ALL PASS (" + n + ")");

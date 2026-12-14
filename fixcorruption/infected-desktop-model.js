(() => {
  const phases = ["Contain the outbreak", "Recover the archive", "Trace persistence", "Rebuild trusted services", "Remove the root infection"];
  const apps = { casebook: "Casebook", files: "File Explorer", logs: "Event Viewer", tasks: "Process Monitor", storage: "Disk Workshop", recovery: "Recovery Lab", startup: "Startup Inspector", network: "Network Console", trust: "Trust Center", services: "Service Console", boot: "Boot Inspector", terminal: "OS Management" };
  const choice = (key, label, options) => ({ key, label, options });
  const input = (key, label, placeholder = "") => ({ key, label, placeholder });
  const baseActions = [
    { id: "evidence", phase: 0, app: "logs", title: "Capture incident evidence", fields: [], deps: [], answer: {}, success: "Evidence snapshot E-05 sealed. Logs remain available even after quarantine." },
    { id: "isolate", phase: 0, app: "network", title: "Isolate the delivery interface", fields: [choice("adapter", "Interface", ["LOOP-0", "WAN-0", "ARCH-1"])], deps: ["evidence"], answer: { adapter: "WAN-0" }, clue: "/incident/traffic.log", success: "WAN-0 isolated. Local archive link and loopback preserved." },
    { id: "freeze", phase: 0, app: "tasks", title: "Suspend the respawn supervisor", fields: [choice("job", "Supervisor", ["job-07", "job-19", "job-42"])], deps: ["isolate"], answer: { job: "job-19" }, clue: "/incident/processes.txt", success: "Supervisor suspended. Its child processes can now be stopped without respawning." },
    { id: "stop", phase: 0, app: "tasks", title: "Stop the infected child processes", fields: [input("pids", "PIDs, separated by commas")], deps: ["freeze"], answer: { pids: "412,608" }, unordered: ["pids"], clue: "/incident/processes.txt", success: "Both infected children stopped. The protected desktop and archive host are still running." },
    { id: "space", phase: 0, app: "storage", title: "Recover working space", fields: [choice("target", "Directory", ["/incident/evidence", "/cache/repair-packages", "/archive/fragments"])], deps: ["stop"], answer: { target: "/cache/repair-packages" }, clue: "/system/storage.txt", success: "Disposable installer cache removed. 768 MB available; evidence and fragments preserved." },
    { id: "mount", phase: 0, app: "storage", title: "Remount the archive", fields: [choice("mode", "Mount mode", ["read-only", "read-write", "format"])], deps: ["space"], answer: { mode: "read-write" }, clue: "/system/storage.txt", success: "Archive remounted read-write. Signed records can now be reconstructed." },
    { id: "route", phase: 1, app: "recovery", title: "Reassemble the route record", fields: [input("order", "Fragment IDs in order", "F?,F?,F?")], deps: ["mount"], answer: { order: "F3,F1,F4" }, clue: "/archive/fragments.txt", success: "Route record reconstructed. /recovered/route.conf is readable." },
    { id: "index", phase: 1, app: "recovery", title: "Restore the matching index snapshot", fields: [choice("snapshot", "Index snapshot", ["IDX-51", "IDX-52", "IDX-53"])], deps: ["route"], answer: { snapshot: "IDX-52" }, clue: "/archive/snapshot-ledger.txt", success: "Index snapshot restored with the archive's matching epoch and signature." },
    { id: "policy", phase: 1, app: "recovery", title: "Restore the trust policy", fields: [choice("snapshot", "Policy snapshot", ["POL-16", "POL-17", "POL-18"])], deps: ["index"], answer: { snapshot: "POL-17" }, clue: "/archive/snapshot-ledger.txt", success: "Trust policy restored. /recovered/trust-policy.txt is readable." },
    { id: "manifest", phase: 1, app: "recovery", title: "Restore the boot manifest", fields: [choice("snapshot", "Manifest snapshot", ["MAN-08", "MAN-09", "MAN-10"])], deps: ["policy"], answer: { snapshot: "MAN-09" }, clue: "/archive/snapshot-ledger.txt", success: "Boot manifest restored. /recovered/boot-manifest.txt is readable." },
    { id: "timeline", phase: 1, app: "logs", title: "Reconstruct the infection timeline", fields: [input("order", "Five event IDs, earliest to latest", "E?,E?,E?,E?,E?")], deps: ["manifest"], answer: { order: "E4,E2,E5,E1,E3" }, clue: "/incident/timeline.log", success: "Timeline verified. The package installed persistence before it encrypted the report." },
    { id: "report", phase: 1, app: "recovery", title: "Recover the encrypted incident report", fields: [input("phrase", "Report recovery word")], deps: ["timeline"], answer: { phrase: "CINDER" }, clue: "/archive/report-envelope.txt", success: "Incident report recovered. /recovered/persistence-report.txt exposes the three relaunch mechanisms." },
    { id: "task", phase: 2, app: "startup", title: "Disable the hidden scheduled task", fields: [choice("entry", "Scheduled task", ["task-07", "task-27", "task-72"])], deps: ["report"], answer: { entry: "task-27" }, clue: "/system/startup-inventory.txt", success: "Malicious scheduled task disabled; the signed archive maintenance task remains enabled." },
    { id: "registry", phase: 2, app: "startup", title: "Remove the login relaunch entry", fields: [choice("entry", "Login entry", ["HKLM/Run/ArchiveHost", "HKCU/Run/ArchiveSync", "HKCU/Run/ClockAgent"])], deps: ["task"], answer: { entry: "HKCU/Run/ArchiveSync" }, clue: "/system/startup-inventory.txt", success: "Unsigned login launcher removed." },
    { id: "extension", phase: 2, app: "startup", title: "Disable the injected browser extension", fields: [choice("entry", "Extension", ["addon-a4", "addon-k9", "addon-t2"])], deps: ["registry"], answer: { entry: "addon-k9" }, clue: "/recovered/persistence-report.txt", success: "Injected extension disabled. It can no longer reinstall the delivery proxy." },
    { id: "hosts", phase: 2, app: "network", title: "Repair the archive host mapping", fields: [input("address", "archive.internal address")], deps: ["extension"], answer: { address: "10.5.0.20" }, clue: "/recovered/route.conf", success: "Archive host mapping restored; the counterfeit endpoint is no longer used." },
    { id: "quarantine", phase: 2, app: "storage", title: "Quarantine the three payload files", fields: [input("files", "Payload IDs, separated by commas", "P?,P?,P?")], deps: ["hosts"], answer: { files: "P2,P4,P6" }, unordered: ["files"], clue: "/system/payload-inventory.txt", success: "Three verified payloads quarantined. Q-05 receipt recorded; legitimate files remain intact." },
    { id: "proxy", phase: 2, app: "network", title: "Remove the forced download proxy", fields: [choice("mode", "Archive proxy mode", ["AUTO", "DIRECT", "REPAIR-RELAY"])], deps: ["quarantine"], answer: { mode: "DIRECT" }, clue: "/recovered/route.conf", success: "Forced proxy removed. Persistent relaunch routes are closed." },
    { id: "network", phase: 3, app: "network", title: "Restore the internal route", fields: [input("gateway", "Gateway"), input("dns", "DNS resolver")], deps: ["proxy"], answer: { gateway: "10.5.0.1", dns: "10.5.0.53" }, clue: "/recovered/route.conf", success: "Internal archive route verified. The hostile WAN remains isolated." },
    { id: "clock", phase: 3, app: "trust", title: "Synchronize the trust clock", fields: [choice("source", "Time authority", ["repair-time.external", "clock.archive.internal", "local-cache"])], deps: ["network"], answer: { source: "clock.archive.internal" }, clue: "/recovered/trust-policy.txt", success: "Clock synchronized against the internal authority." },
    { id: "certificate", phase: 3, app: "trust", title: "Install the verified root certificate", fields: [choice("root", "Root fingerprint", ["5C:17:09:A0", "5C:17:09:AF", "5C:18:09:AF"])], deps: ["clock"], answer: { root: "5C:17:09:AF" }, clue: "/recovered/trust-policy.txt", success: "Archive root trusted. Counterfeit and retired roots rejected." },
    { id: "transport", phase: 3, app: "services", title: "Bring up the transport service", fields: [choice("service", "Service", ["repair-transport", "archive-transport", "public-relay"])], deps: ["certificate"], answer: { service: "archive-transport" }, clue: "/system/service-graph.txt", success: "Trusted archive transport online." },
    { id: "catalog", phase: 3, app: "services", title: "Bring up the catalog service", fields: [choice("service", "Service", ["catalog-v1", "catalog-v2", "repair-catalog"])], deps: ["transport"], answer: { service: "catalog-v2" }, clue: "/system/service-graph.txt", success: "Matching-epoch catalog online. Archive records are searchable." },
    { id: "integrity", phase: 3, app: "services", title: "Bring up the integrity service", fields: [choice("service", "Service", ["integrity-watch", "repair-watch", "legacy-watch"])], deps: ["catalog"], answer: { service: "integrity-watch" }, clue: "/system/service-graph.txt", success: "Integrity monitor online. Hidden boot-slot divergence detected; inspect the boot report." },
    { id: "boot-audit", phase: 4, app: "boot", title: "Identify the infected boot slot", fields: [choice("slot", "Slot to isolate", ["A", "B", "both"])], deps: ["integrity"], answer: { slot: "B" }, clue: "/system/boot-scan.txt", success: "Slot B isolated. Signed slot A remains available for restoration." },
    { id: "unseal", phase: 4, app: "boot", title: "Unseal the boot repair console", fields: [input("code", "Archive / policy / manifest tokens", "XX-XX-XX")], deps: ["boot-audit"], answer: { code: "5C-17-09" }, clue: "/system/boot-scan.txt", success: "Three-source authorization accepted. Boot restoration unlocked." },
    { id: "boot-restore", phase: 4, app: "boot", title: "Restore the isolated boot slot", fields: [choice("source", "Source slot", ["A", "B"]), input("hash", "Approved image digest")], deps: ["unseal"], answer: { source: "A", hash: "A9F0" }, clue: "/recovered/boot-manifest.txt", success: "Slot B rebuilt from the signed image. Both boot slots now match the trusted manifest." },
    { id: "rebuild", phase: 4, app: "terminal", title: "Rebuild the archive index", fields: [input("command", "Maintenance command")], deps: ["boot-restore"], answer: { command: "index --rebuild /archive" }, clue: "/docs/management-guide.txt", success: "Archive index rebuilt. All recovered records pass reference checks." },
    { id: "purge", phase: 4, app: "storage", title: "Purge the confirmed quarantine", fields: [input("receipt", "Quarantine receipt")], deps: ["rebuild"], answer: { receipt: "Q-05" }, clue: "/system/quarantine.txt", success: "Confirmed payloads removed. Evidence snapshot E-05 preserved for the final audit." },
    { id: "seal", phase: 4, app: "terminal", title: "Run the final integrity audit", fields: [input("command", "Audit command")], deps: ["purge"], answer: { command: "audit --seal" }, clue: "/docs/management-guide.txt", success: "AUDIT SEALED. No active infection, persistence hooks, or boot divergence remain. Desktop restored." },
  ];
  const { newSeed, restoreSeed, random, shuffle } = window.HackuleanPuzzleVariants;
  const initial = (seed = newSeed()) => ({ done: [], notes: "", seed });
  function restore(saved) {
    const state = initial(saved ? restoreSeed(saved.seed) : newSeed());
    if (typeof saved?.notes === "string") state.notes = saved.notes.slice(0, 12000);
    for (const action of baseActions) if (saved?.done?.includes?.(action.id) && action.deps.every(id => state.done.includes(id))) state.done.push(action.id);
    return state;
  }
  function phase(state) { const next = baseActions.find(action => !state.done.includes(action.id)); return next ? next.phase : 5; }

  function makeEvidence(seed) {
    if (!seed) return { translate: text => text, swapSlots: false };
    const int = random(seed);
    const aliases = new Map();
    const permute = labels => {
      const shuffled = shuffle(labels, int);
      labels.forEach((label, index) => aliases.set(label, shuffled[index]));
    };
    const add = pairs => Object.entries(pairs).forEach(([from, to]) => aliases.set(from, to));
    const pick = values => values[int(values.length)];

    // Move the identities through the evidence together, rather than changing
    // a repair's accepted input independently of the file that explains it.
    permute(["job-07", "job-19", "job-42"]);
    add({
      "412": String(200 + int(200)),
      "608": String(500 + int(100)),
      "WAN-0": `WAN-${1 + int(4)}`,
      "/cache/repair-packages": pick(["/cache/staged-downloads", "/cache/update-packages", "/cache/delivery-staging"]),
    });

    permute(["F1", "F2", "F3", "F4"]);
    permute(["IDX-51", "IDX-52", "IDX-53"]);
    permute(["POL-16", "POL-17", "POL-18"]);
    permute(["MAN-08", "MAN-09", "MAN-10"]);
    permute(["E1", "E2", "E3", "E4", "E5"]);
    const word = pick(["BEACON", "EMBERS", "QUARTZ", "SILVER", "COBALT"]);
    add({ CINDER: word, "token C": `token ${word[0]}`, "token IN": `token ${word.slice(1, 3)}`, "token D": `token ${word[3]}`, "token ER": `token ${word.slice(4)}` });

    permute(["task-07", "task-27", "task-72"]);
    permute(["HKCU/Run/ArchiveSync", "HKCU/Run/ClockAgent"]);
    permute(["addon-a4", "addon-k9", "addon-t2"]);
    aliases.set("k9", aliases.get("addon-k9").slice("addon-".length));
    permute(["P1", "P2", "P3", "P4", "P5", "P6"]);

    const tokens = [pick(["3B", "6D", "8E"]), pick(["24", "35", "46"]), pick(["0B", "0E", "1C"])];
    add({
      "10.5.0.1": `10.5.0.${11 + int(8)}`,
      "10.5.0.53": `10.5.0.${60 + int(10)}`,
      "clock.archive.internal": pick(["time.archive.internal", "ntp.archive.internal", "clock-vault.archive.internal"]),
      "archive-transport": pick(["archive-link", "archive-channel", "vault-transport"]),
      "catalog-v2": pick(["catalog-v3", "catalog-v4", "catalog-v5"]),
      "integrity-watch": pick(["integrity-guard", "integrity-probe", "integrity-audit"]),
      "5C:17:09:AF": `${tokens.join(":")}:AF`,
      "5C:17:09:A0": `${tokens.join(":")}:A0`,
      "5C:18:09:AF": `${tokens[0]}:18:${tokens[2]}:AF`,
      "ARCHIVE_TOKEN=5C": `ARCHIVE_TOKEN=${tokens[0]}`,
      "POLICY_TOKEN=17": `POLICY_TOKEN=${tokens[1]}`,
      "MANIFEST_TOKEN=09": `MANIFEST_TOKEN=${tokens[2]}`,
      "5C-17-09": tokens.join("-"),
      A9F0: pick(["B7E1", "F2C4", "A6D3"]),
      "Q-05": `Q-${21 + int(20)}`,
    });
    const swapSlots = int(2) === 1;
    if (swapSlots) add({ "A: label": "B: label", "B: label": "A: label", "Slot A": "Slot B", "slot A": "slot B", "Slot B": "Slot A", "slot B": "slot A" });
    const pattern = [...aliases.keys()].sort((a, b) => b.length - a.length).map(key => key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    const search = new RegExp(`(?<![\\w])(?:${pattern})(?![\\w])`, "g");
    return { translate: text => text.replace(search, value => aliases.get(value)), swapSlots };
  }

  function forRun(seed) {
    const { translate, swapSlots } = makeEvidence(seed);
    const int = random(seed);
    const actions = seed ? baseActions.map(action => ({
      ...action,
      fields: action.fields.map(field => field.options ? { ...field, options: shuffle(field.options.map(translate), int) } : field),
      answer: Object.fromEntries(Object.entries(action.answer).map(([key, value]) => [
        key, swapSlots && (value === "A" || value === "B") ? (value === "A" ? "B" : "A") : translate(value),
      ])),
      success: translate(action.success),
    })) : baseActions;
    return { phases, apps, actions, phase, undo, translate, apply: (state, id, values) => apply(actions, state, id, values), files: state => files(state, translate) };
  }

  function apply(actions, state, id, values = {}) {
    const action = actions.find(action => action.id === id);
    if (!action) return { state, message: "Unknown operation. No changes made." };
    if (state.done.includes(id)) return { state, message: "This repair is already verified and saved." };
    const blocked = action.deps.filter(dep => !state.done.includes(dep));
    if (blocked.length) return { state, message: `Blocked: ${blocked.map(dep => actions.find(a => a.id === dep).title).join("; ")}. Existing repairs are safe.` };
    const normalize = (key, value) => {
      const text = String(value ?? "").trim();
      return action.unordered?.includes(key) ? text.split(",").map(s => s.trim()).sort().join(",") : key === "order" ? text.split(",").map(s => s.trim()).join(",") : text;
    };
    if (!Object.entries(action.answer).every(([key, answer]) => normalize(key, values[key]) === normalize(key, answer))) return { state, message: "Verification failed. The operation does not match the evidence. Nothing was changed; you can retry." };
    return { state: { ...state, done: [...state.done, id] }, message: action.success };
  }
  function undo(state) {
    if (!state.done.length) return { state, message: "No committed repair to undo." };
    const id = state.done[state.done.length - 1];
    return { state: { ...state, done: state.done.slice(0, -1) }, message: `Undid: ${baseActions.find(a => a.id === id).title}. Earlier repairs and notes are retained.` };
  }
  function files(state, translate) {
    const has = id => state.done.includes(id);
    const records = {
      "/docs/incident-brief.txt": "INCIDENT 05\nEmergencyRepair.pkg installed sixteen payloads. The desktop is running in a protected session.\nCapture evidence before isolating the delivery interface. Preserve local archive access.\nCompare records carefully; names alone are not proof. Each program keeps its own form drafts.\nNo deadline. Failed verification changes nothing. Repairs can be undone.\nNotes and committed repairs are saved automatically.",
      "/incident/traffic.log": "CAPTURE 04:12\nWAN-0 → repair-cdn.external:443  4.8 MB received\nARCH-1 → archive.internal:7443  signed local archive\nLOOP-0 → desktop-host:3100  local window manager\n04:13 WAN-0 → repair-cdn.external:8443  payload acknowledgements\nContain the external delivery interface; keep the local archive and desktop alive.",
      "/incident/processes.txt": "PID 7    desktop-host    parent job-07  signer ARCHIVE\nPID 52   archive-host    parent job-42  signer ARCHIVE\nPID 412  repair-helper   parent job-19  signer NONE\nPID 608  cache-health    parent job-19  signer NONE\njob-19 respawns both unsigned children whenever either exits.\nSuspend their shared supervisor before stopping the children. Preserve signed hosts.",
      "/system/storage.txt": "VOLUME /archive: read-only while installer children hold its lock\nFree: 48 MB; recovery reserve: 512 MB\n/cache/repair-packages: 720 MB — disposable downloaded installers\n/incident/evidence: 64 MB — sealed audit source; retain\n/archive/fragments: 12 MB — only surviving route record; retain\nAfter releasing the process lock and recovering space, remount read-write. Formatting destroys recovery sources.",
      "/archive/fragments.txt": has("mount") ? "ROUTE RECORD FRAGMENTS\nReconstruct by contiguous byte offsets. Ignore a fragment belonging to another record.\nF1: record R5, bytes 32–63, checksum PASS\nF2: record R4, bytes 0–31, checksum PASS\nF3: record R5, bytes 0–31, checksum PASS\nF4: record R5, bytes 64–95, checksum PASS\nRecord reconstruction requires the three IDs in byte order." : "E_VOLUME_LOCKED: remount the archive before reading fragments.",
      "/archive/snapshot-ledger.txt": has("route") ? "ARCHIVE REQUIREMENTS: epoch 52; policy revision 17; boot generation 9.\nChoose matching records with valid signatures, not simply the newest.\nIDX-51 epoch51 signed; IDX-52 epoch52 signed; IDX-53 epoch52 signature FAIL\nPOL-16 rev16 signed; POL-17 rev17 signed; POL-18 rev17 signature FAIL\nMAN-08 gen8 signed; MAN-09 gen9 signed; MAN-10 gen10 unsigned\nCross-check these requirements against the reconstructed route record." : "Index unavailable until route reconstruction.",
      "/recovered/route.conf": has("route") ? "ARCHIVE_TOKEN=5C\nEPOCH=52\nPOLICY_REVISION=17\nBOOT_GENERATION=9\nHOST archive.internal=10.5.0.20\nGATEWAY=10.5.0.1\nDNS=10.5.0.53\nPROXY=DIRECT\nOnly ARCH-1 is needed for trusted internal services. WAN-0 should stay isolated." : "Route record fragmented. Reconstruction required.",
      "/recovered/trust-policy.txt": has("policy") ? "POLICY_TOKEN=17\nTRUSTED_TIME=clock.archive.internal\nACTIVE_ROOT=5C:17:09:AF\nRETIRED_ROOT=5C:17:09:A0\n5C:18:09:AF is a look-alike issuer.\nRoot installation requires a verified network route and synchronized time." : "Trust policy unavailable. Restore its signed snapshot.",
      "/recovered/boot-manifest.txt": has("manifest") ? "MANIFEST_TOKEN=09\nGENERATION=9\nAPPROVED_IMAGE_DIGEST=A9F0\nTRUSTED_SIGNER=ARCHIVE\nThe source for boot restoration must match all three properties.\nDo not trust the label CURRENT by itself." : "Boot manifest unavailable. Restore its signed snapshot.",
      "/incident/timeline.log": "EVENTS (export order is unreliable; sequence counter is authoritative):\nE1 seq104  CONNECT   token D\nE2 seq102  LAUNCH    token IN\nE3 seq105  ENCRYPT   token ER\nE4 seq101  DOWNLOAD token C\nE5 seq103  REGISTER token [empty]\nClock jumps during the infection, so displayed times cannot establish order. Submit event IDs in increasing sequence order.",
      "/archive/report-envelope.txt": has("timeline") ? "REPORT ENVELOPE\nRecovery word: concatenate the event tokens in the verified timeline order. Omit the empty token.\nThe result is a six-letter word. Case matters." : "The report envelope requires a verified event timeline.",
      "/recovered/persistence-report.txt": has("report") ? "PERSISTENCE REPORT\nThe three relaunch mechanisms share signer NONE and payload digest 91DE. Friendly labels imitate signed tools.\nThe scheduled task invokes a payload by digest. The login entry belongs to the current user, not the machine.\nBrowser add-on ID ends in k9; its origin is repair-cdn.external. Disable all three before quarantining payloads.\nHOSTS and proxy were overwritten to route archive requests through the installer. Restore them from route.conf." : "Encrypted report. Reconstruct the timeline and recover its word first.",
      "/system/startup-inventory.txt": "SCHEDULED TASKS\ntask-07 Archive Maintenance → digest A9F0, signer ARCHIVE\ntask-27 Archive Maintenance → digest 91DE, signer NONE\ntask-72 Cache Cleanup → digest 8841, signer ARCHIVE\nLOGIN\nHKLM/Run/ArchiveHost → A9F0, ARCHIVE\nHKCU/Run/ArchiveSync → 91DE, NONE\nHKCU/Run/ClockAgent → 8841, ARCHIVE\nEXTENSIONS\naddon-a4: Archive Reader, archive.internal\naddon-k9: Archive Reader, repair-cdn.external\naddon-t2: Time Helper, clock.archive.internal",
      "/system/payload-inventory.txt": "PAYLOADS: Compare the recovered report's digest and signer. Similar names are intentional.\nP1 /system/archive-host   digest A9F0 signer ARCHIVE\nP2 /user/archive-sync    digest 91DE signer NONE\nP3 /system/cache-health  digest 8841 signer ARCHIVE\nP4 /plugins/archive-ui   digest 91DE signer NONE\nP5 /system/task-runner   digest A9F0 signer ARCHIVE\nP6 /tasks/archive-maint  digest 91DE signer NONE\nQuarantine only the three infected payloads; no permanent deletion until the root is repaired.",
      "/system/service-graph.txt": "TRUSTED SERVICE GRAPH\nnetwork + trusted clock + current root → archive-transport\narchive-transport + epoch52 index → catalog-v2\ncatalog-v2 → integrity-watch\nDECOYS\nrepair-transport and repair-watch: unsigned, external endpoint\ncatalog-v1: epoch51 only\nrepair-catalog: unsigned clone\npublic-relay: not required by this archive\nlegacy-watch: retired implementation\nStart the valid service at each layer; inspect the new boot scan after integrity-watch is running.",
      "/system/boot-scan.txt": has("integrity") ? "BOOT SLOT SCAN\nA: label STANDBY, generation9, digest A9F0, signer ARCHIVE\nB: label CURRENT, generation9, digest 91DE, signer NONE\nCompare against the recovered boot manifest. Isolate the divergent slot.\nThe repair console requires three tokens, joined with hyphens in this order: ARCHIVE / POLICY / MANIFEST. These are in the three recovered files.\nRestore the isolated slot from the approved source, then rebuild the archive index." : "Integrity service offline. No trustworthy boot scan available.",
      "/system/quarantine.txt": has("quarantine") ? "RECEIPT Q-05\nPayload IDs: P2,P4,P6\nReason: unsigned digest 91DE, confirmed persistence chain\nDo not purge until boot restoration and archive reindexing are complete. Evidence snapshot E-05 must be retained." : "Quarantine is empty.",
      "/docs/management-guide.txt": "OS MANAGEMENT CONSOLE\nReview each operation card before executing. Operations commit only when their prerequisites are satisfied.\nREBUILD: runs the archive index rebuild against a target volume. Use the archive root volume after trusted boot restoration.\nAUDIT: verifies the entire chain and seals the archive. Use the sealing scope after the quarantine purge.\nUse Refresh status to review committed repairs without executing an operation.",
    };
    return Object.fromEntries(Object.entries(records).map(([path, contents]) => [path, translate(contents)]));
  }
  window.HackuleanInfectedDesktopModel = Object.freeze({ ...forRun(0), forRun, initial, restore });
})();

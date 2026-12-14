(() => {
  const errors = [
    { id: "rogue", code: "PROC_RESPAWN", text: "key-sync-helper owns a recovery lock and keeps restarting. Check its startup registration.", flag: "rogueStopped" },
    { id: "disk", code: "DISK_RESERVE", text: "Recovery volume has 64 MB free. Repairs require at least 256 MB of working space.", flag: "cacheCleared" },
    { id: "mount", code: "VOLUME_READ_ONLY", text: "Recovery volume is mounted read-only. Writes are blocked while the recovery lock is held.", flag: "mounted" },
    { id: "manifest", code: "ROUTE_MAP_MISSING", text: "/system/route.map failed verification. A signed generation-7 backup is required.", flag: "manifest" },
    { id: "network", code: "ROUTE_UNREACHABLE", text: "The configured gateway and resolver do not match the recovery route map.", flag: "network" },
    { id: "clock", code: "CLOCK_UNTRUSTED", text: "System time predates the recovery certificates. Network time synchronization failed.", flag: "clock" },
    { id: "certificate", code: "ROOT_NOT_TRUSTED", text: "Key broker cannot verify its recovery authority. Consult /vault/trust-policy.txt.", flag: "certificate" },
    { id: "broker", code: "BROKER_OFFLINE", text: "key-broker is stopped. It requires a reachable route and a valid trust chain.", flag: "broker" },
    { id: "index", code: "KEY_INDEX_MISSING", text: "The broker has no index for /vault/keys. Index maintenance is available in the terminal.", flag: "index" },
    { id: "audit", code: "AUDIT_UNSEALED", text: "The repair session has not passed its final integrity audit.", flag: "audit" },
  ];
  const { newSeed, restoreSeed, random, shuffle } = window.HackuleanPuzzleVariants;
  const flags = ["startupDisabled", ...errors.map(error => error.flag)];
  function restore(saved) {
    return { ...Object.fromEntries(flags.map(flag => [flag, saved?.[flag] === true])), seed: saved ? restoreSeed(saved.seed) : newSeed() };
  }

  function forRun(seed) {
    const int = random(seed);
    const pick = options => options[int(options.length)];
    const generation = seed ? 8 + int(12) : 7;
    const expired = seed ? generation + pick([-1, 1]) : 6;
    const gateway = seed ? `10.${generation}.0.${11 + int(10)}` : "10.7.0.1";
    const resolver = seed ? `10.${generation}.0.${41 + int(35)}` : "10.7.0.53";
    const staleGateway = `10.${expired}.0.1`;
    const staleResolver = `10.${expired}.0.53`;
    const root = seed ? `${pick(["5B", "6C", "8D"])}:03:7F:${pick(["24", "32", "45"])}` : "7A:03:7F:21";
    const retiredRoot = seed ? `${root.slice(0, -2)}${root.endsWith("32") ? "24" : "32"}` : "7A:03:7F:20";
    const helper = seed ? pick(["vault-sync-agent", "route-map-helper", "key-recovery-loader"]) : "key-sync-helper";
    const pid = seed ? 201 + int(600) : 404;
    const cache = seed ? pick(["/cache/stale-transfers", "/cache/failed-updates", "/cache/package-staging"]) : "/cache/update-fragments";
    const cacheSize = (seed ? 32 + int(17) : 42) * 10;
    const broker = seed ? pick(["vault-broker", "key-catalog-broker", "recovery-key-service"]) : "key-broker";
    const target = seed ? pick(["/vault/keyring", "/vault/emergency-keys", "/vault/key-catalog"]) : "/vault/keys";
    const backup = `/backups/route.map.v${generation}`;
    const staleBackup = `/backups/route.map.v${expired}`;
    const scenario = { generation, expired, staleGateway, staleResolver, root, retiredRoot, helper, pid, cache, cacheSize, broker, target, backup, staleBackup };
    const orderOptions = values => seed ? shuffle(values, random(seed)) : values;
    return {
      scenario, orderOptions,
      pending: state => pending(state, scenario),
      file: (path, state) => file(path, state, scenario, gateway, resolver),
      act: (state, action, value) => act(state, action, value, scenario, gateway, resolver),
    };
  }

  function pending(state, scenario) {
    return errors.filter(error => !state[error.flag]).map(error => ({
      ...error,
      text: error.text.replace("key-sync-helper", scenario.helper).replace("generation-7", `generation-${scenario.generation}`)
        .replace("key-broker", scenario.broker).replace("/vault/keys", scenario.target),
    }));
  }

  function file(path, state, scenario, gateway, resolver) {
    const { generation, expired, staleGateway, staleResolver, backup, staleBackup, root, target, cache, cacheSize } = scenario;
    const files = {
      "/system/route.map": state.manifest ? `GENERATION ${generation} — VERIFIED\nGATEWAY=${gateway}\nRESOLVER=${resolver}\nTIME_SOURCE=recovery-clock.internal` : "E_ROUTE_MAP_MISSING: unreadable. Restore from a verified backup.",
      [backup]: `GENERATION ${generation} — SIGNATURE VALID\nGATEWAY=${gateway}\nRESOLVER=${resolver}\nApproved recovery route map.`,
      [staleBackup]: `GENERATION ${expired} — EXPIRED\nGATEWAY=${staleGateway}\nRESOLVER=${staleResolver}\nDo not deploy to generation-${generation} recovery nodes.`,
      "/vault/trust-policy.txt": `RECOVERY TRUST POLICY\nRequired root fingerprint: ${root}\nReject development roots and roots with a different fingerprint.\nCertificate validity requires synchronized system time.`,
      [target]: state.index ? "Emergency key catalog — INDEX VERIFIED\nAccess remains controlled by WARDEN." : `Key records found, but catalog.idx is missing.\nMaintenance target: ${target}`,
      "/docs/repair-notes.txt": `Preserve audit records. ${cache} contains disposable failed downloads (${cacheSize} MB).\nAn ended startup helper will respawn until its startup entry is disabled.\nRestore signed files only after remounting the volume read-write.\nUse Terminal help for index maintenance and final audit commands.`,
    };
    return files[path] || "File not found in the recovery filesystem.";
  }
  function act(state, action, value, scenario, gateway, resolver) {
    const next = { ...state };
    const reply = message => ({ state: next, message });
    const { generation, root, helper, cacheSize, broker, target } = scenario;
    switch (action) {
      case "disable-startup":
        if (value !== "helper") return reply("Protected system startup entry. No changes made.");
        next.startupDisabled = true; return reply(`${helper} startup entry disabled. Its existing process must still be stopped.`);
      case "end-process":
        if (value !== "helper") return reply("Protected desktop process. Ending it would destroy the repair workspace; request rejected.");
        if (!next.startupDisabled) return reply(`${helper} respawned from its startup registration. The recovery lock is still held.`);
        next.rogueStopped = true; return reply(`${helper} stopped. Recovery lock released.`);
      case "cleanup":
        if (value !== "cache") return reply("Audit records are required evidence, not disposable data. Nothing was deleted. Read /docs/repair-notes.txt.");
        next.cacheCleared = true; return reply(`${cacheSize} MB of abandoned update fragments removed. Free space: ${cacheSize + 64} MB.`);
      case "mount":
        if (!next.rogueStopped) return reply(`E_LOCK_HELD: ${helper} still owns the recovery lock.`);
        if (!next.cacheCleared) return reply("E_NO_SPACE: remount journal needs at least 256 MB free.");
        next.mounted = true; return reply("Recovery volume remounted read-write.");
      case "restore-file":
        if (!next.mounted) return reply("E_READ_ONLY: remount the recovery volume before restoring files.");
        if (value !== `v${generation}`) return reply(`E_BACKUP_GENERATION: this backup is unapproved. The current system requires generation ${generation}.`);
        next.manifest = true; return reply(`Signed generation-${generation} route map restored to /system/route.map.`);
      case "network":
        if (next.network) return reply("The verified network route is already committed.");
        if (!next.manifest) return reply("E_NO_MANIFEST: restore /system/route.map before configuring the route.");
        if (value?.gateway?.trim() !== gateway || value?.resolver?.trim() !== resolver) return reply("E_ROUTE_MISMATCH: settings do not match /system/route.map. Edit them and try again.");
        next.network = true; return reply("Gateway and resolver verified. Recovery network reachable.");
      case "sync-time":
        if (!next.network) return reply("E_TIME_ROUTE: cannot reach recovery-clock.internal until the network route is repaired.");
        next.clock = true; return reply("System time synchronized with the recovery clock.");
      case "trust":
        if (!next.clock) return reply("E_CERT_TIME: certificate validity cannot be checked against an untrusted system clock.");
        if (value !== root) return reply("E_TRUST_POLICY: root fingerprint does not match /vault/trust-policy.txt. Trust store unchanged.");
        next.certificate = true; return reply(`Recovery root ${root} verified and installed.`);
      case "start-service":
        if (value !== "broker") return reply("That protected service is already running. No restart is needed.");
        if (!next.network || !next.clock || !next.certificate) return reply(`E_DEPENDENCY: ${broker} needs a working network, synchronized clock, and verified root certificate.`);
        next.broker = true; return reply(`${broker} started. It reports a missing catalog index; see System Logs.`);
      case "command": {
        const command = String(value || "").trim().replace(/\s+/g, " ");
        if (command === "help") return reply("RECOVERY COMMANDS\nhelp\nstatus\ninspect <path>\nrebuild-index <directory>\naudit --seal\nPaths and dependency failures are recorded in File Manager and System Logs.");
        if (command === "status") return reply(pending(next, scenario).map(error => `${error.code}: ${error.text}`).join("\n") || "All ten faults repaired. Audit sealed.");
        if (command.startsWith("inspect ")) return reply(file(command.slice(8), next, scenario, gateway, resolver));
        if (command.startsWith("rebuild-index ")) {
          if (command.slice(14) !== target) return reply("E_INDEX_TARGET: not a key catalog directory. Check the broker's reported path.");
          if (!next.broker || !next.mounted) return reply(`E_INDEX_DEPENDENCY: ${broker} must be running on a writable recovery volume.`);
          next.index = true; return reply(`${target}/catalog.idx rebuilt and verified. Final integrity audit is now available.`);
        }
        if (command === "audit --seal") {
          const remaining = pending(next, scenario).filter(error => error.id !== "audit");
          if (remaining.length) return reply(`E_AUDIT_BLOCKED: ${remaining.length} unresolved faults. Run status for details.`);
          next.audit = true; return reply("Integrity audit sealed. All ten errors resolved. Challenge 3 passed; emergency keys remain guarded.");
        }
        return reply("Unknown command. Type help to list supported commands.");
      }
      default: return reply("No operation selected.");
    }
  }
  window.HackuleanDesktopModel = Object.freeze({ restore, forRun });
})();

(async () => {
  const { api, DEFAULT_SETTINGS, loadSettings, saveSettings, clone } = globalThis.TopicTube;
  const $ = (id) => document.getElementById(id);
  const lines = (s) => s.split("\n").map((x) => x.trim()).filter(Boolean);

  let settings = await loadSettings();

  let saveTimer;
  const save = (delay = 0) => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveSettings(settings), delay);
  };
  // Popups close abruptly; flush pending edits.
  addEventListener("pagehide", () => { clearTimeout(saveTimer); saveSettings(settings); });

  // confirm() is unavailable in Firefox popups, so use "click twice" buttons.
  function confirmClick(btn, label, action) {
    let armed = false, t;
    const orig = btn.textContent;
    btn.addEventListener("click", () => {
      if (armed) { clearTimeout(t); btn.textContent = orig; armed = false; return action(); }
      armed = true;
      btn.textContent = label;
      t = setTimeout(() => { armed = false; btn.textContent = orig; }, 2500);
    });
  }

  function renderTopics() {
    const box = $("topics");
    box.textContent = "";
    settings.topics.forEach((topic, i) => {
      const node = $("topicTpl").content.firstElementChild.cloneNode(true);
      const on = node.querySelector(".on");
      const name = node.querySelector(".name");
      const kwBox = node.querySelector(".kw");
      const kw = node.querySelector(".keywords");

      on.checked = topic.on;
      name.value = topic.name;
      kw.value = topic.keywords.join("\n");
      node.querySelector(".edit").textContent = `Keywords (${topic.keywords.length})`;

      on.onchange = () => { topic.on = on.checked; save(); };
      name.oninput = () => { topic.name = name.value; save(400); };
      kw.oninput = () => {
        topic.keywords = lines(kw.value);
        node.querySelector(".edit").textContent = `Keywords (${topic.keywords.length})`;
        save(500);
      };
      node.querySelector(".edit").onclick = () => { kwBox.hidden = !kwBox.hidden; };
      confirmClick(node.querySelector(".del"), "Delete?", () => {
        settings.topics.splice(i, 1);
        renderTopics();
        save();
      });
      box.appendChild(node);
    });
  }

  function render() {
    $("enabled").checked = settings.enabled;
    document.body.classList.toggle("off", !settings.enabled);
    $("allowChannels").value = settings.allowChannels.join("\n");
    $("blockKeywords").value = settings.blockKeywords.join("\n");
    for (const k of ["hideShorts", "filterSearch", "dimInsteadOfHide", "guardWatchPage"]) $(k).checked = settings[k];
    renderTopics();
  }

  $("enabled").onchange = (e) => {
    settings.enabled = e.target.checked;
    document.body.classList.toggle("off", !settings.enabled);
    save();
    setTimeout(refreshStats, 300);
  };
  for (const k of ["hideShorts", "filterSearch", "dimInsteadOfHide", "guardWatchPage"]) {
    $(k).onchange = (e) => { settings[k] = e.target.checked; save(); };
  }
  $("allowChannels").oninput = (e) => { settings.allowChannels = lines(e.target.value); save(500); };
  $("blockKeywords").oninput = (e) => { settings.blockKeywords = lines(e.target.value); save(500); };

  $("addTopic").onclick = () => {
    settings.topics.push({ id: `t${Date.now()}`, name: "New topic", on: true, keywords: [] });
    renderTopics();
    const last = $("topics").lastElementChild;
    last.querySelector(".kw").hidden = false;
    last.querySelector(".name").select();
    save();
  };

  confirmClick($("reset"), "Click again to reset", () => {
    settings = clone(DEFAULT_SETTINGS);
    render();
    save();
  });

  async function refreshStats() {
    const el = $("stats");
    try {
      const [tab] = await api.tabs.query({ active: true, currentWindow: true });
      const s = await api.tabs.sendMessage(tab.id, { type: "tt:stats" });
      el.textContent = !s?.active
        ? "Filtering is off on this page."
        : `This page: ${s.shown} shown · ${s.hidden} hidden`;
    } catch {
      el.textContent = "Open a YouTube tab (reload it if you just installed TopicTube).";
    }
  }

  render();
  refreshStats();
})();

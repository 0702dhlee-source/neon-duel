(() => {
  "use strict";

  const weapons = [
    { name: "펄스 피스톨", label: "PULSE PISTOL", damage: 11, cooldown: 0.34, speed: 610, range: 520, spread: 0, shots: 1, radius: 4, color: "#66f1df", description: "밸런스형 · 빠른 연사 · 안정적인 명중률" },
    { name: "버스트 라이플", label: "BURST RIFLE", damage: 6, cooldown: 0.62, speed: 560, range: 470, spread: 0.12, shots: 3, radius: 3, color: "#8bb8ff", description: "3점사 · 근중거리에서 강력한 연속 공격" },
    { name: "장궁", label: "STAR BOW", damage: 22, cooldown: 0.78, speed: 820, range: 700, spread: 0, shots: 1, radius: 3, color: "#c5a1ff", description: "장거리 · 빠른 화살 · 강력한 한 발" },
    { name: "산탄 블래스터", label: "SCATTER BLASTER", damage: 5, cooldown: 0.58, speed: 510, range: 300, spread: 0.58, shots: 6, radius: 3, color: "#ffc46b", description: "산탄 6발 · 가까이 붙을수록 위협적" },
    { name: "레일 랜스", label: "RAIL LANCE", damage: 29, cooldown: 1.05, speed: 1050, range: 900, spread: 0, shots: 1, radius: 5, color: "#ff85ab", description: "초장거리 · 묵직한 한 발 · 긴 재장전" },
    { name: "오비탈 디스크", label: "ORBITAL DISC", damage: 15, cooldown: 0.57, speed: 390, range: 440, spread: 0, shots: 1, radius: 7, color: "#78d5ff", description: "느리지만 넓은 투사체 · 예측샷에 강함" },
    { name: "트윈 대거", label: "TWIN DAGGERS", damage: 18, cooldown: 0.42, speed: 0, range: 74, spread: 0.74, shots: 1, radius: 0, color: "#ff79b4", description: "근접 무기 · 빠르게 파고들어 두 번 베기" },
    { name: "서리 지팡이", label: "FROST STAFF", damage: 8, cooldown: 0.5, speed: 440, range: 480, spread: 0, shots: 1, radius: 8, color: "#85e9ff", description: "적중 시 둔화 · 넓은 얼음 투사체" },
    { name: "빔 캐논", label: "BEAM CANNON", damage: 19, cooldown: 0.92, speed: 0, range: 640, spread: 0, shots: 1, radius: 0, color: "#ffe07d", description: "즉시 발사 · 긴 사거리 · 조준이 중요" },
    { name: "혜성 해머", label: "COMET HAMMER", damage: 24, cooldown: 0.84, speed: 0, range: 92, spread: 0.55, shots: 1, radius: 0, color: "#ff9f70", description: "강력한 근접 타격 · 넓은 공격 범위" }
  ];
  const difficulties = {
    easy: { name: "쉬움", reward: 100, movementSpeed: 155, cooldownScale: 1.4, reactionMin: 0.45, reactionRange: 0.18, aimError: 0.32, attackRange: 0.88, dashChance: 0.25 },
    normal: { name: "중급", reward: 150, movementSpeed: 185, cooldownScale: 1, reactionMin: 0.24, reactionRange: 0.18, aimError: 0.14, attackRange: 0.94, dashChance: 0.48 },
    hard: { name: "어려움", reward: 200, movementSpeed: 215, cooldownScale: 0.82, reactionMin: 0.13, reactionRange: 0.1, aimError: 0.04, attackRange: 0.99, dashChance: 0.68 },
    nuclear: { name: "핵", reward: 300, movementSpeed: 245, cooldownScale: 0.72, reactionMin: 0.08, reactionRange: 0.06, aimError: 0.015, attackRange: 1, dashChance: 0.82 }
  };
  const progressKey = "neonDuelProgressV1";
  const accountSessionKey = "neonDuelAccountSessionV1";
  const accountListKey = "neonDuelAccountListV1";

  const intro = document.getElementById("intro-screen");
  const gameScreen = document.getElementById("game-screen");
  const sky = document.getElementById("sky-canvas");
  const arena = document.getElementById("arena");
  const ctx = arena.getContext("2d");
  const skyCtx = sky.getContext("2d");
  const weaponOne = document.getElementById("weapon-p1");
  const weaponTwo = document.getElementById("weapon-p2");
  const weaponThree = document.getElementById("weapon-p3");
  const difficultySelect = document.getElementById("ai-difficulty");
  const summary = document.getElementById("weapon-summary");
  const saveStatus = document.getElementById("save-status");
  const onlinePanel = document.getElementById("online-panel");
  const modeCards = document.querySelector(".mode-cards");
  const aiSettings = document.querySelector(".ai-settings");
  const weaponSetup = document.querySelector(".weapon-setup");
  const introFoot = document.querySelector(".intro-foot");
  const controlsRow = document.querySelector(".controls-row");
  const localControlsMarkup = controlsRow.innerHTML;
  const pressed = new Set();
  const stars = [];
  const meteors = [];
  let skyFrame = 0;
  let gameFrame = 0;
  let lastTime = 0;
  let game = null;
  let soundOn = false;
  let audioContext = null;
  let arenaWidth = 0;
  let arenaHeight = 0;
  let progress = loadProgress();
  let onlineSession = null;
  let accountSession = loadAccountSession();
  let onlinePollTimer = null;
  let onlinePolling = false;
  let pendingKeyGuideStart = null;
  let localPlayerCount = 2;
  const onlineActionSequences = { attack: 0, skill: 0, defense: 0, parry: 0 };

  weapons.forEach((weapon, index) => {
    [weaponOne, weaponTwo, weaponThree].forEach(select => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = weapon.name;
      select.append(option);
    });
  });
  weaponTwo.value = "2";
  weaponThree.value = "4";

  function updateWeaponSummary() {
    const first = weapons[Number(weaponOne.value)];
    const second = weapons[Number(weaponTwo.value)];
    const third = weapons[Number(weaponThree.value)];
    const firstIndex = Number(weaponOne.value);
    const secondIndex = Number(weaponTwo.value);
    const thirdIndex = Number(weaponThree.value);
    const firstLevel = Math.min(10, Math.floor((progress.weaponMastery[firstIndex] || 0) / 100));
    const secondLevel = Math.min(10, Math.floor((progress.weaponMastery[secondIndex] || 0) / 100));
    const thirdLevel = Math.min(10, Math.floor((progress.weaponMastery[thirdIndex] || 0) / 100));
    summary.innerHTML = `<strong>P1 ${first.label}</strong> · ${first.description} · 숙련 Lv.${firstLevel} <span style="color:#565b72"> / </span> <strong>P2 ${second.label}</strong> · ${second.description} · 숙련 Lv.${secondLevel} <span style="color:#565b72"> / </span> <strong>P3 ${third.label}</strong> · ${third.description} · 숙련 Lv.${thirdLevel}`;
  }
  weaponOne.addEventListener("change", updateWeaponSummary);
  weaponTwo.addEventListener("change", updateWeaponSummary);
  weaponThree.addEventListener("change", updateWeaponSummary);
  document.getElementById("buy-armor").addEventListener("click", buyArmor);
  document.getElementById("shop-toggle").addEventListener("click", () => openShop());
  document.getElementById("shop-close").addEventListener("click", closeShop);
  document.getElementById("shop-backdrop").addEventListener("click", closeShop);
  window.addEventListener("keydown", event => {
    if (event.key === "Escape") closeShop();
  });
  updateWeaponSummary();
  renderProgress();

  function loadAccountSession() {
    try {
      const parsed = JSON.parse(localStorage.getItem(accountSessionKey) || "null");
      return parsed && typeof parsed.pin === "string" && typeof parsed.token === "string"
        ? parsed
        : null;
    } catch (error) {
      return null;
    }
  }

  function getAccountList() {
    try {
      const parsed = JSON.parse(localStorage.getItem(accountListKey) || "[]");
      return Array.isArray(parsed) ? parsed.filter(item => item && typeof item.pin === "string") : [];
    } catch (error) {
      return [];
    }
  }

  function rememberAccount(pin, label) {
    const list = getAccountList().filter(item => item.pin !== pin);
    list.unshift({ pin, label: String(label || "내 계정").slice(0, 24) });
    localStorage.setItem(accountListKey, JSON.stringify(list.slice(0, 10)));
    renderAccountList();
  }

  function openAccountModal() {
    document.getElementById("account-modal").hidden = false;
    renderAccountList();
  }

  function closeAccountModal() {
    document.getElementById("account-modal").hidden = true;
  }

  function setAccountStatus(message, isError = false) {
    const status = document.getElementById("account-status");
    status.textContent = message;
    status.classList.toggle("error", isError);
  }

  function renderAccountList() {
    const list = document.getElementById("account-list");
    list.replaceChildren();
    const accounts = getAccountList();
    if (accounts.length === 0) {
      const empty = document.createElement("span");
      empty.textContent = "아직 저장된 계정이 없습니다.";
      list.append(empty);
      return;
    }
    accounts.forEach(account => {
      const item = document.createElement("div");
      item.className = "account-list-item";
      const label = document.createElement("span");
      label.textContent = `${account.label} · ${account.pin}`;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "로그인";
      button.addEventListener("click", () => loginAccount(account.pin, true));
      item.append(label, button);
      list.append(item);
    });
  }

  function setupAccountUi() {
    document.getElementById("account-toggle").addEventListener("click", openAccountModal);
    document.getElementById("account-close").addEventListener("click", closeAccountModal);
    document.getElementById("account-backdrop").addEventListener("click", closeAccountModal);
    document.getElementById("account-tab-login").addEventListener("click", () => {
      document.getElementById("account-tab-login").classList.add("active");
      document.getElementById("account-tab-create").classList.remove("active");
      document.getElementById("account-login-form").hidden = false;
      document.getElementById("account-create-form").hidden = true;
    });
    document.getElementById("account-tab-create").addEventListener("click", () => {
      document.getElementById("account-tab-create").classList.add("active");
      document.getElementById("account-tab-login").classList.remove("active");
      document.getElementById("account-create-form").hidden = false;
      document.getElementById("account-login-form").hidden = true;
    });
    document.getElementById("account-login-form").addEventListener("submit", event => {
      event.preventDefault();
      const pin = document.getElementById("account-login-pin").value.trim().toUpperCase();
      loginAccount(pin, true);
    });
    document.getElementById("account-create-form").addEventListener("submit", event => {
      event.preventDefault();
      createAccount();
    });
    document.getElementById("account-logout").addEventListener("click", () => {
      accountSession = null;
      localStorage.removeItem(accountSessionKey);
      document.getElementById("account-button-label").textContent = "로그인";
      document.getElementById("account-logout").hidden = true;
      setAccountStatus("로그아웃했습니다.");
    });
  }

  async function accountRequest(path, payload) {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    let data = {};
    try {
      data = await response.json();
    } catch (error) {
      throw new Error("서버 응답을 읽을 수 없습니다.");
    }
    if (!response.ok) throw new Error(data.error || "요청에 실패했습니다.");
    return data;
  }

  async function createAccount() {
    try {
      setAccountStatus("계정을 만드는 중...");
      const data = await accountRequest("/api/accounts/create", {
        label: document.getElementById("account-create-label").value.trim(),
        progress,
      });
      accountSession = { pin: data.pin, token: data.token, label: data.label };
      localStorage.setItem(accountSessionKey, JSON.stringify(accountSession));
      rememberAccount(data.pin, data.label);
      progress = normalizeProgress(data.progress);
      localStorage.setItem(progressKey, JSON.stringify(progress));
      renderProgress();
      document.getElementById("account-created").hidden = false;
      document.getElementById("account-created-pin").textContent = data.pin;
      document.getElementById("account-button-label").textContent = data.label;
      document.getElementById("account-logout").hidden = false;
      setAccountStatus("계정이 생성되고 기록이 서버에 저장되었습니다.");
    } catch (error) {
      setAccountStatus(error.message, true);
    }
  }

  async function loginAccount(pin, showModalStatus) {
    if (!/^[A-HJKMNP-Z23456789]{8}$/.test(pin)) {
      if (showModalStatus) setAccountStatus("계정 PIN은 영문 대문자와 숫자 8자리여야 합니다.", true);
      return;
    }
    try {
      if (showModalStatus) setAccountStatus("계정을 확인하는 중...");
      const data = await accountRequest("/api/accounts/login", { pin });
      accountSession = { pin: data.pin, token: data.token, label: data.label };
      localStorage.setItem(accountSessionKey, JSON.stringify(accountSession));
      rememberAccount(data.pin, data.label);
      progress = normalizeProgress(data.progress);
      localStorage.setItem(progressKey, JSON.stringify(progress));
      document.getElementById("account-login-pin").value = data.pin;
      document.getElementById("account-button-label").textContent = data.label;
      document.getElementById("account-logout").hidden = false;
      renderProgress();
      if (showModalStatus) {
        setAccountStatus("로그인했습니다. 서버 기록을 불러왔습니다.");
      }
    } catch (error) {
      if (showModalStatus) setAccountStatus(error.message, true);
      saveStatus.textContent = "로그인 필요";
      saveStatus.classList.add("save-error");
    }
  }

  function normalizeProgress(parsed) {
    if (!parsed || typeof parsed !== "object") return loadProgress();
    const history = Array.isArray(parsed.history) ? parsed.history : [];
    const armorDurability = Number.isFinite(parsed.armorDurability)
      ? Math.min(400, Math.max(0, parsed.armorDurability))
      : 400;
    const savedMastery = Array.isArray(parsed.weaponMastery) ? parsed.weaponMastery : [];
    return {
      xp: Number.isFinite(parsed.xp) && parsed.xp >= 0 ? parsed.xp : 0,
      matches: Number.isFinite(parsed.matches) && parsed.matches >= 0 ? parsed.matches : 0,
      wins: Number.isFinite(parsed.wins) && parsed.wins >= 0 ? parsed.wins : history.filter(record => record && record.result === "win").length,
      losses: Number.isFinite(parsed.losses) && parsed.losses >= 0 ? parsed.losses : history.filter(record => record && record.result === "loss").length,
      spentStars: Number.isFinite(parsed.spentStars) && parsed.spentStars >= 0 ? parsed.spentStars : 0,
      armorOwned: parsed.armorOwned === true && armorDurability > 0,
      armorDurability,
      weaponMastery: weapons.map((_, index) => Number.isFinite(savedMastery[index]) ? Math.max(0, Math.min(1000, savedMastery[index])) : 0),
      history
    };
  }

  function loadProgress() {
    try {
      const saved = localStorage.getItem(progressKey);
      if (!saved)       return { xp: 0, matches: 0, wins: 0, losses: 0, spentStars: 0, armorOwned: false, armorDurability: 400, weaponMastery: weapons.map(() => 0), history: [] };
      const parsed = JSON.parse(saved);
      const history = Array.isArray(parsed.history) ? parsed.history : [];
      const armorDurability = Number.isFinite(parsed.armorDurability)
        ? Math.min(400, Math.max(0, parsed.armorDurability))
        : 400;
      const savedMastery = Array.isArray(parsed.weaponMastery) ? parsed.weaponMastery : [];
      return {
        xp: Number.isFinite(parsed.xp) && parsed.xp >= 0 ? parsed.xp : 0,
        matches: Number.isFinite(parsed.matches) && parsed.matches >= 0 ? parsed.matches : 0,
        wins: Number.isFinite(parsed.wins) && parsed.wins >= 0 ? parsed.wins : (history.length ? history.filter(record => record && record.result === "win").length : parsed.aiWins || 0),
        losses: Number.isFinite(parsed.losses) && parsed.losses >= 0 ? parsed.losses : history.filter(record => record && record.result === "loss").length,
        spentStars: Number.isFinite(parsed.spentStars) && parsed.spentStars >= 0 ? parsed.spentStars : 0,
        armorOwned: parsed.armorOwned === true && armorDurability > 0,
        armorDurability,
        weaponMastery: weapons.map((_, index) => Number.isFinite(savedMastery[index]) ? Math.max(0, Math.min(1000, savedMastery[index])) : 0),
        history
      };
    } catch (error) {
      console.error("플레이 기록을 불러오지 못했습니다.", error);
      saveStatus.textContent = "기록 읽기 실패";
      saveStatus.classList.add("save-error");
      return { xp: 0, matches: 0, wins: 0, losses: 0, spentStars: 0, armorOwned: false, armorDurability: 400, weaponMastery: weapons.map(() => 0), history: [] };
    }
  }

  function getEarnedStars() {
    return progress.xp < 1000 ? 0 : Math.floor((progress.xp - 1000) / 1200) + 1;
  }

  function openShop() {
    document.getElementById("shop-modal").hidden = false;
    renderProgress();
  }

  function closeShop() {
    document.getElementById("shop-modal").hidden = true;
  }

  function getAvailableStars() {
    return Math.max(0, getEarnedStars() - progress.spentStars);
  }

  function buyArmor() {
    if (progress.armorOwned) return;
    if (getAvailableStars() < 1) {
      saveStatus.textContent = "별이 부족합니다";
      saveStatus.classList.add("save-error");
      window.setTimeout(() => {
        saveStatus.textContent = "자동 저장";
        saveStatus.classList.remove("save-error");
      }, 1800);
      return;
    }
    progress.spentStars += 1;
    progress.armorOwned = true;
    progress.armorDurability = 400;
    saveProgress();
    renderProgress();
  }

  function saveProgress() {
    try {
      localStorage.setItem(progressKey, JSON.stringify(progress));
      saveStatus.textContent = "자동 저장";
      saveStatus.classList.remove("save-error");
      if (accountSession) {
        saveProgressToAccount();
      }
      return true;
    } catch (error) {
      console.error("플레이 기록을 저장하지 못했습니다.", error);
      saveStatus.textContent = "저장 실패";
      saveStatus.classList.add("save-error");
      return false;
    }
  }

  async function saveProgressToAccount() {
    if (!accountSession) return;
    try {
      await accountRequest("/api/accounts/save", {
        pin: accountSession.pin,
        token: accountSession.token,
        progress,
      });
      saveStatus.textContent = "계정 저장 완료";
      saveStatus.classList.remove("save-error");
    } catch (error) {
      if (error.message.includes("인증") || error.message.includes("올바르지")) {
        try {
          const data = await accountRequest("/api/accounts/login", { pin: accountSession.pin });
          accountSession.token = data.token;
          localStorage.setItem(accountSessionKey, JSON.stringify(accountSession));
          await accountRequest("/api/accounts/save", {
            pin: accountSession.pin,
            token: accountSession.token,
            progress,
          });
          saveStatus.textContent = "계정 저장 완료";
          saveStatus.classList.remove("save-error");
          return;
        } catch (retryError) {
          console.error("계정 기록을 저장하지 못했습니다.", retryError);
        }
      } else {
        console.error("계정 기록을 저장하지 못했습니다.", error);
      }
      saveStatus.textContent = "로컬만 저장됨";
      saveStatus.classList.add("save-error");
    }
  }

  function renderProgress() {
    const stars = getEarnedStars();
    const nextStar = stars === 0 ? 1000 : 1000 + stars * 1200;
    const currentStar = stars === 0 ? 0 : 1000 + (stars - 1) * 1200;
    const ratio = Math.min(100, ((progress.xp - currentStar) / (nextStar - currentStar)) * 100);
    document.getElementById("xp-total").textContent = progress.xp.toLocaleString("ko-KR");
    document.getElementById("rank-stars").textContent = "★".repeat(Math.min(stars, 5)) + "☆".repeat(Math.max(0, 3 - stars));
    document.getElementById("rank-name").textContent = stars === 0 ? "별을 향해" : `별 ${stars}개`;
    document.getElementById("xp-fill").style.width = `${ratio}%`;
    document.getElementById("xp-next").textContent = `다음 별까지 ${(nextStar - progress.xp).toLocaleString("ko-KR")} XP`;
    const availableStars = getAvailableStars();
    document.getElementById("available-stars").textContent = String(availableStars);
    document.getElementById("shop-star-count").textContent = String(availableStars);
    document.getElementById("armor-durability").textContent = `내구도 ${progress.armorDurability} / 400`;
    document.getElementById("armor-durability-fill").style.width = `${progress.armorDurability / 4}%`;
    const buyArmorButton = document.getElementById("buy-armor");
    if (progress.armorOwned) {
      buyArmorButton.innerHTML = "구매 완료";
      buyArmorButton.disabled = true;
    } else if (availableStars >= 1) {
      buyArmorButton.innerHTML = "<span>★</span> 별 1개 구매";
      buyArmorButton.disabled = false;
    } else {
      buyArmorButton.innerHTML = "<span>★</span> 별 필요";
      buyArmorButton.disabled = false;
    }
    document.getElementById("matches-total").textContent = progress.matches.toLocaleString("ko-KR");
    document.getElementById("wins-total").textContent = progress.wins.toLocaleString("ko-KR");
    document.getElementById("losses-total").textContent = progress.losses.toLocaleString("ko-KR");
    document.getElementById("history-count").textContent = String(progress.history.length);
    const list = document.getElementById("history-list");
    list.replaceChildren();
    const recent = progress.history.slice(-5).reverse();
    if (recent.length === 0) {
      const empty = document.createElement("li");
      empty.className = "history-empty";
      empty.textContent = "아직 대전 기록이 없습니다.";
      list.append(empty);
      return;
    }
    recent.forEach(record => {
      const row = document.createElement("li");
      const label = document.createElement("span");
      const result = document.createElement("span");
      const date = new Date(record.date);
      const dateLabel = Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("ko-KR", { month: "2-digit", day: "2-digit" });
      const modeLabel = record.mode === "ai" ? `AI ${record.difficulty}` : record.mode === "online" ? "온라인 대전" : "2인 대전";
      label.textContent = `${dateLabel} · ${modeLabel}`;
      result.className = `history-result ${record.result}`;
      result.textContent = `${record.result === "win" ? "승리" : record.result === "loss" ? "패배" : "무승부"}${record.xp ? ` +${record.xp} XP` : ""}`;
      row.append(label, result);
      list.append(row);
    });
  }

  const difficultyHints = {
    easy: "느린 반응과 적은 대시 · AI 승리 시 100 XP",
    normal: "균형 잡힌 반응과 속도 · AI 승리 시 150 XP",
    hard: "빠른 반응과 적극적인 공격 · AI 승리 시 200 XP",
    nuclear: "최종 난이도 · AI 두 명과 동시 대전 · 승리 시 300 XP"
  };
  difficultySelect.addEventListener("change", () => {
    document.getElementById("difficulty-hint").textContent = difficultyHints[difficultySelect.value];
  });

  async function postApi(path, body) {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify(body)
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || `서버 오류 (${response.status})`);
    return payload;
  }

  function setRoomStatus(message, isError) {
    const status = document.getElementById("room-status");
    status.textContent = message;
    status.classList.toggle("room-error", Boolean(isError));
  }

  function openOnlinePanel() {
    modeCards.hidden = true;
    aiSettings.hidden = true;
    weaponSetup.hidden = true;
    introFoot.hidden = true;
    onlinePanel.hidden = false;
    document.getElementById("room-details").hidden = true;
    setRoomStatus("PIN을 만들거나 친구의 PIN을 입력하세요.", false);
  }

  function closeOnlinePanel() {
    stopOnlineRoom();
    onlinePanel.hidden = true;
    document.getElementById("room-create").disabled = false;
    document.getElementById("room-join").disabled = false;
    document.getElementById("host-start").hidden = false;
    modeCards.hidden = false;
    aiSettings.hidden = false;
    weaponSetup.hidden = false;
    introFoot.hidden = false;
  }

  function showRoomDetails(role, pin) {
    const details = document.getElementById("room-details");
    details.hidden = false;
    document.getElementById("room-create").disabled = true;
    document.getElementById("room-join").disabled = true;
    document.getElementById("room-code").textContent = pin;
    document.getElementById("room-address").textContent = `현재 주소: ${window.location.origin} · 친구에게는 공인 IP:8765 주소를 전달하세요`;
    document.getElementById("host-start").hidden = role !== "host";
    document.getElementById("host-start").disabled = true;
    document.getElementById("room-pin").value = "";
  }

  function startOnlinePolling() {
    if (onlinePollTimer) window.clearInterval(onlinePollTimer);
    onlinePollTimer = window.setInterval(() => { pollOnlineRoom(); }, 80);
    pollOnlineRoom();
  }

  async function createOnlineRoom() {
    if (window.location.protocol === "file:") {
      setRoomStatus("index.html을 파일로 직접 열었어요. run_server.bat을 실행한 뒤 http://localhost:8765 에 접속하세요.", true);
      document.getElementById("room-details").hidden = false;
      return;
    }
    const button = document.getElementById("room-create");
    button.disabled = true;
    try {
      const room = await postApi("/api/rooms/create", {});
      onlineSession = { pin: room.pin, token: room.token, slot: 0, role: "host" };
      showRoomDetails("host", room.pin);
      setRoomStatus("친구가 같은 서버 주소에서 PIN으로 참여할 때까지 기다리는 중...", false);
      startOnlinePolling();
    } catch (error) {
      setRoomStatus(`방을 만들지 못했습니다: ${error.message}`, true);
    } finally {
      button.disabled = Boolean(onlineSession);
    }
  }

  async function joinOnlineRoom() {
    if (window.location.protocol === "file:") {
      setRoomStatus("index.html을 파일로 직접 열었어요. run_server.bat을 실행한 뒤 http://localhost:8765 에 접속하세요.", true);
      document.getElementById("room-details").hidden = false;
      return;
    }
    const pin = document.getElementById("room-pin").value.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(pin)) {
      setRoomStatus("PIN은 영문 대문자와 숫자 6자리로 입력하세요.", true);
      document.getElementById("room-details").hidden = false;
      return;
    }
    const button = document.getElementById("room-join");
    button.disabled = true;
    try {
      const room = await postApi("/api/rooms/join", { pin });
      onlineSession = { pin: room.pin, token: room.token, slot: 1, role: "guest" };
      onlineActionSequences.attack = 0;
      onlineActionSequences.skill = 0;
      showRoomDetails("guest", room.pin);
      setRoomStatus("방에 연결됐습니다. 호스트가 대전을 시작하기를 기다립니다.", false);
      startOnlinePolling();
      openKeyGuide("online", "guest");
    } catch (error) {
      setRoomStatus(`참여하지 못했습니다: ${error.message}`, true);
      document.getElementById("room-details").hidden = false;
    } finally {
      button.disabled = Boolean(onlineSession);
    }
  }

  async function pollOnlineRoom() {
    if (!onlineSession || onlinePolling) return;
    onlinePolling = true;
    try {
      const isHost = onlineSession.slot === 0;
      const response = await postApi("/api/rooms/poll", {
        pin: onlineSession.pin,
        token: onlineSession.token,
        input: isHost ? null : readOnlineInput(),
        state: isHost && game && game.mode === "online" ? serializeGame() : null
      });
      if (isHost) {
        const startButton = document.getElementById("host-start");
        startButton.disabled = response.playerCount < 2 || Boolean(game && game.mode === "online");
        if (response.playerCount > 1 && (!game || game.mode !== "online")) {
          setRoomStatus("친구가 참여했습니다. 대전 시작을 누르세요.", false);
        }
        if (game && game.mode === "online") game.remoteInput = response.opponentInput || {};
      } else if (response.state && game && game.mode === "online") {
        applyOnlineSnapshot(response.state);
      }
      if (!isHost && !response.state && game && game.mode === "online") {
        document.getElementById("net-status").textContent = "HOST STARTING";
      } else if (game && game.mode === "online") {
        document.getElementById("net-status").textContent = "CONNECTED";
      }
    } catch (error) {
      const message = `연결이 끊겼습니다. 재연결 중... (${error.message})`;
      if (game && game.mode === "online") document.getElementById("net-status").textContent = "RECONNECTING";
      else setRoomStatus(message, true);
    } finally {
      onlinePolling = false;
    }
  }

  function readOnlineInput() {
    return {
      up: pressed.has("w"),
      left: pressed.has("a"),
      down: pressed.has("s"),
      right: pressed.has("d"),
      attackSeq: onlineActionSequences.attack,
      skillSeq: onlineActionSequences.skill,
      defenseSeq: onlineActionSequences.defense,
      parrySeq: onlineActionSequences.parry
    };
  }

  function serializeGame() {
    if (!game) return null;
    return {
      width: arenaWidth,
      height: arenaHeight,
      time: game.time,
      over: game.over,
      winnerId: game.winnerId,
      players: game.players.map(player => ({
        id: player.id, x: player.x, y: player.y, vx: player.vx, vy: player.vy,
        health: player.health, maxHealth: player.maxHealth, angle: player.angle,
        dashCooldown: player.dashCooldown, dashTime: player.dashTime,
        damageReductionTime: player.damageReductionTime,
        damageReductionCooldown: player.damageReductionCooldown,
        parryTime: player.parryTime,
        parryCooldown: player.parryCooldown,
        combo: player.combo,
        comboTime: player.comboTime,
        armorReduction: player.armorReduction,
        invulnerable: player.invulnerable, slowTime: player.slowTime, hitFlash: player.hitFlash,
        weaponIndex: weapons.indexOf(player.weapon)
      })),
      projectiles: game.projectiles,
      beams: game.beams,
      particles: game.particles,
      screenShake: game.screenShake
    };
  }

  function applyOnlineSnapshot(snapshot) {
    if (!game || game.over) return;
    game.time = snapshot.time;
    const scaleX = arenaWidth / (snapshot.width || arenaWidth);
    const scaleY = arenaHeight / (snapshot.height || arenaHeight);
    game.players.forEach((player, index) => {
      const remote = snapshot.players[index];
      Object.assign(player, remote, { x: remote.x * scaleX, y: remote.y * scaleY });
      player.weapon = weapons[remote.weaponIndex] || player.weapon;
    });
    game.projectiles = (snapshot.projectiles || []).map(projectile => ({
      ...projectile, x: projectile.x * scaleX, y: projectile.y * scaleY
    }));
    game.beams = (snapshot.beams || []).map(beam => ({ ...beam, x: beam.x * scaleX, y: beam.y * scaleY }));
    game.particles = (snapshot.particles || []).map(particle => ({
      ...particle, x: particle.x * scaleX, y: particle.y * scaleY
    }));
    game.screenShake = snapshot.screenShake || 0;
    document.getElementById("online-waiting").hidden = true;
    updateHud();
    if (snapshot.over) {
      const winner = game.players.find(player => player.id === snapshot.winnerId) || null;
      finishMatch(winner);
    }
  }

  function beginOnlineGame() {
    if (!onlineSession || onlineSession.slot !== 0 || (game && game.mode === "online")) return;
    document.getElementById("host-start").disabled = true;
    openKeyGuide("online", "host");
  }

  function openKeyGuide(mode, role) {
    pendingKeyGuideStart = () => {
      startGame(mode, role);
      if (mode === "online" && role === "host") {
        document.getElementById("room-status").textContent = "대전 중";
      }
    };
    document.getElementById("key-guide-mode").textContent =
      mode === "ai" ? "AI DUEL" : mode === "local" ? "LOCAL DUEL" : "ONLINE PIN DUEL";
    const playerCountChoice = document.getElementById("local-player-count");
    playerCountChoice.hidden = mode !== "local";
    const startButton = document.getElementById("key-guide-start");
    startButton.disabled = mode === "local";
    if (mode === "local") {
      document.querySelectorAll("[data-player-count]").forEach(option => option.classList.remove("active"));
    }

    const grid = document.getElementById("key-guide-grid");
    grid.replaceChildren();
    grid.classList.toggle("two-player", mode === "online");

    if (mode === "ai") {
      grid.append(makeKeyGuidePlayer("P1 · PLAYER", "p1", ["WASD", "SPACE", "G", "P", "I"]));
      grid.append(makeKeyGuidePlayer("NOVA-1 · AI", "p2", [], true));
      if (difficultySelect.value === "nuclear") {
        grid.append(makeKeyGuidePlayer("NOVA-2 · AI", "p3", [], true));
      }
    } else if (mode === "local") {
      updateLocalKeyGuide();
    } else {
      const selfName = role === "guest" ? "P2 · YOU" : "P1 · HOST";
      const peerName = role === "guest" ? "P1 · HOST" : "P2 · PEER";
      grid.append(
        makeKeyGuidePlayer(selfName, role === "guest" ? "p2" : "p1", ["WASD", "SPACE", "G", "P", "I"]),
        makeKeyGuidePlayer(peerName, role === "guest" ? "p1" : "p2", ["WASD", "SPACE", "G", "P", "I"], true)
      );
    }
    document.getElementById("key-guide-modal").hidden = false;
  }

  function makeKeyGuidePlayer(name, dotClass, keys, isAI) {
    const card = document.createElement("div");
    card.className = `key-guide-player${isAI ? " ai" : ""}`;
    const title = document.createElement("span");
    title.className = `key-guide-name ${dotClass}`;
    title.textContent = name;
    card.append(title);

    const labels = ["이동", "공격", "대시", "피해 감소", "패링"];
    if (keys.length === 0) {
      const empty = document.createElement("div");
      empty.className = "key-guide-row";
      empty.textContent = "수동 조작 없음";
      card.append(empty);
      return card;
    }
    keys.forEach((key, index) => {
      const row = document.createElement("div");
      row.className = "key-guide-row";
      if (key === "WASD" || key === "IJKL" || key === "ARROWS") {
        const pad = document.createElement("div");
        pad.className = "key-guide-wasd";
        const symbols = key === "WASD" ? ["W", "A", "S", "D"] :
          key === "IJKL" ? ["I", "J", "K", "L"] : ["↑", "←", "↓", "→"];
        symbols.forEach(symbol => {
          const keyElement = document.createElement("span");
          keyElement.className = "key-guide-key";
          keyElement.textContent = symbol;
          pad.append(keyElement);
        });
        row.append(pad, document.createTextNode(labels[index]));
      } else if (key === "—") {
        row.append(document.createTextNode(""), document.createTextNode(labels[index]));
      } else {
        const keyElement = document.createElement("span");
        keyElement.className = "key-guide-key";
        keyElement.textContent = key;
        row.append(keyElement, document.createTextNode(labels[index]));
      }
      card.append(row);
    });
    return card;
  }

  function updateLocalKeyGuide() {
    const grid = document.getElementById("key-guide-grid");
    grid.className = "key-guide-grid";
    grid.replaceChildren(
      makeKeyGuidePlayer("P1 · PLAYER", "p1", ["WASD", "SPACE", "G", "3", "4"]),
      makeKeyGuidePlayer("P2 · PLAYER", "p2", ["IJKL", "O", "P", "—", "7"])
    );
    if (localPlayerCount === 3) {
      grid.append(makeKeyGuidePlayer("P3 · PLAYER", "p3", ["ARROWS", "ENTER", "R SHIFT", "DELETE", "END"]));
    }
  }

  document.querySelectorAll("[data-player-count]").forEach(button => {
    button.addEventListener("click", () => {
      localPlayerCount = Number(button.dataset.playerCount);
      document.querySelectorAll("[data-player-count]").forEach(option => {
        option.classList.toggle("active", Number(option.dataset.playerCount) === localPlayerCount);
      });
      updateLocalKeyGuide();
      document.getElementById("key-guide-start").disabled = false;
      document.getElementById("key-guide-mode").textContent = `LOCAL ${localPlayerCount}P DUEL`;
    });
  });

  function startFromKeyGuide() {
    const start = pendingKeyGuideStart;
    pendingKeyGuideStart = null;
    document.getElementById("key-guide-modal").hidden = true;
    if (game && game.mode === "online") {
      document.getElementById("room-status").textContent = "대전 중";
    }
    if (start) start();
  }

  document.getElementById("key-guide-start").addEventListener("click", startFromKeyGuide);
  document.getElementById("key-guide-backdrop").addEventListener("click", startFromKeyGuide);

  async function stopOnlineRoom() {
    if (onlinePollTimer) window.clearInterval(onlinePollTimer);
    onlinePollTimer = null;
    const session = onlineSession;
    onlineSession = null;
    if (session) {
      try {
        await postApi("/api/rooms/leave", { pin: session.pin, token: session.token });
      } catch (error) {
        console.warn("온라인 방 연결을 종료하지 못했습니다.", error);
      }
    }
  }

  document.querySelectorAll(".mode-card").forEach(button => button.addEventListener("click", () => {
    if (button.dataset.mode === "online") openOnlinePanel();
    else openKeyGuide(button.dataset.mode);
  }));
  document.getElementById("room-create").addEventListener("click", createOnlineRoom);
  document.getElementById("room-join").addEventListener("click", joinOnlineRoom);
  document.getElementById("room-pin").addEventListener("keydown", event => {
    if (event.key === "Enter") joinOnlineRoom();
  });
  document.getElementById("host-start").addEventListener("click", beginOnlineGame);
  document.getElementById("online-back").addEventListener("click", closeOnlinePanel);

  function resizeSky() {
    const rect = sky.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    sky.width = Math.max(1, Math.round(rect.width * ratio));
    sky.height = Math.max(1, Math.round(rect.height * ratio));
    skyCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    stars.length = 0;
    const count = Math.floor(rect.width * rect.height / 5000);
    for (let i = 0; i < count; i++) {
      stars.push({ x: Math.random() * rect.width, y: Math.random() * rect.height, size: Math.random() * 1.4 + 0.35, alpha: Math.random() * 0.6 + 0.2, phase: Math.random() * 7 });
    }
  }

  function drawSky() {
    const rect = sky.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    skyCtx.clearRect(0, 0, width, height);
    const glow = skyCtx.createRadialGradient(width * 0.77, height * 0.2, 0, width * 0.77, height * 0.2, height * 0.75);
    glow.addColorStop(0, "rgba(54, 68, 128, .27)");
    glow.addColorStop(1, "rgba(10, 13, 30, 0)");
    skyCtx.fillStyle = glow;
    skyCtx.fillRect(0, 0, width, height);
    for (const star of stars) {
      skyCtx.globalAlpha = star.alpha * (0.7 + Math.sin(skyFrame * 0.025 + star.phase) * 0.3);
      skyCtx.fillStyle = "#dce9ff";
      skyCtx.beginPath();
      skyCtx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      skyCtx.fill();
    }
    skyCtx.globalAlpha = 1;
    if (Math.random() < 0.035 && meteors.length < 5) {
      meteors.push({ x: width * (0.44 + Math.random() * 0.65), y: Math.random() * height * 0.58, vx: -(4 + Math.random() * 5), vy: 3 + Math.random() * 3, length: 30 + Math.random() * 75, life: 0 });
    }
    for (let i = meteors.length - 1; i >= 0; i--) {
      const meteor = meteors[i];
      meteor.x += meteor.vx;
      meteor.y += meteor.vy;
      meteor.life++;
      const tailX = meteor.x - meteor.vx * meteor.length / 6;
      const tailY = meteor.y - meteor.vy * meteor.length / 6;
      const trail = skyCtx.createLinearGradient(meteor.x, meteor.y, tailX, tailY);
      trail.addColorStop(0, "rgba(202, 249, 255, .95)");
      trail.addColorStop(.2, "rgba(118, 206, 255, .55)");
      trail.addColorStop(1, "rgba(118, 206, 255, 0)");
      skyCtx.strokeStyle = trail;
      skyCtx.lineWidth = 1.4;
      skyCtx.beginPath();
      skyCtx.moveTo(meteor.x, meteor.y);
      skyCtx.lineTo(tailX, tailY);
      skyCtx.stroke();
      if (meteor.life > 70 || meteor.x < -100 || meteor.y > height + 80) meteors.splice(i, 1);
    }
    skyFrame++;
    requestAnimationFrame(drawSky);
  }

  function resizeArena() {
    const rect = arena.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    arena.width = Math.max(1, Math.round(rect.width * ratio));
    arena.height = Math.max(1, Math.round(rect.height * ratio));
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    arenaWidth = rect.width;
    arenaHeight = rect.height;
    if (game) {
      game.players.forEach((player, index) => {
        player.x = Math.min(Math.max(player.x, 30), arenaWidth - 30);
        if (index === 0) player.x = Math.min(player.x, arenaWidth * 0.43);
        if (index > 0) player.x = Math.max(player.x, arenaWidth * 0.57);
      });
      game.players.forEach(player => { player.y = Math.min(Math.max(player.y, 100), arenaHeight - 38); });
    }
  }

  function makePlayer(id, x, y, weaponIndex, isAI) {
    return {
      id, x, y, vx: 0, vy: 0, health: 200, maxHealth: 200, angle: id === 1 ? 0 : Math.PI,
      weapon: weapons[weaponIndex], cooldown: 0, dashCooldown: 0, dashTime: 0, invulnerable: 0,
      damageReductionTime: 0,
      damageReductionCooldown: 0,
      parryTime: 0,
      parryCooldown: 0,
      combo: 0,
      comboTime: 0,
      armorReduction: id === 1 && progress.armorOwned && progress.armorDurability > 0 ? 0.05 : 0,
      slowTime: 0, hitFlash: 0, score: 0, aiDecision: 0, aiMoveX: 0, aiMoveY: 0, difficulty: null, isAI: Boolean(isAI)
    };
  }

  function startGame(mode, onlineRole) {
    cancelAnimationFrame(gameFrame);
    intro.hidden = true;
    gameScreen.hidden = false;
    document.getElementById("match-mode").textContent =
      mode === "ai" ? "AI DUEL" : mode === "online" ? "ONLINE PIN DUEL" : `LOCAL FFA ${localPlayerCount}P DUEL`;
    document.getElementById("net-status").textContent = mode === "online" ? (onlineRole === "host" ? "WAITING FOR PEER" : "CONNECTING") : "BEST OF ONE";
    document.getElementById("p2-title").textContent = mode === "ai" ? "NOVA-1 · AI" : mode === "online" && onlineRole === "guest" ? "YOU · P2" : "PLAYER 2";
    document.getElementById("p1-weapon-name").textContent = weapons[Number(weaponOne.value)].label;
    document.getElementById("p2-weapon-name").textContent = weapons[Number(weaponTwo.value)].label;
    document.getElementById("p3-title").textContent = mode === "ai" ? "NOVA-2 · AI" : "PLAYER 3";
    document.getElementById("p3-weapon-name").textContent = weapons[Number(weaponThree.value)].label;
    const hasThirdPlayer = (mode === "local" && localPlayerCount === 3) || (mode === "ai" && difficultySelect.value === "nuclear");
    document.getElementById("p3-hud").hidden = !hasThirdPlayer;
    document.getElementById("round-overlay").hidden = true;
    document.getElementById("xp-earned").hidden = true;
    document.getElementById("play-again").hidden = mode === "online";
    document.getElementById("result-menu").textContent = mode === "online" ? "방 나가기" : "메뉴로 돌아가기";
    document.getElementById("online-waiting").hidden = mode !== "online" || onlineRole !== "guest";
    controlsRow.innerHTML = mode === "online" ? onlineControlsMarkup(onlineRole) :
      mode === "ai" ? singlePlayerControlsMarkup(difficultySelect.value === "nuclear") :
      localPlayerCount === 3 ? localThreePlayerControlsMarkup() : localTwoPlayerControlsMarkup();
    resizeArena();
    const selectedDifficulty = difficulties[difficultySelect.value] || difficulties.normal;
    game = {
      mode, role: onlineRole || null, difficulty: selectedDifficulty, time: 60, over: false, winnerId: null,
      particles: [], projectiles: [], beams: [], screenShake: 0, remoteInput: {}, remotePrevious: { attackSeq: 0, skillSeq: 0, defenseSeq: 0, parrySeq: 0 },
      players: [
        makePlayer(1, arenaWidth * 0.2, arenaHeight * 0.5, Number(weaponOne.value)),
        makePlayer(2, arenaWidth * 0.77, arenaHeight * 0.34, Number(weaponTwo.value), mode === "ai"),
        ...((mode === "local" && localPlayerCount === 3) || (mode === "ai" && difficultySelect.value === "nuclear")
          ? [makePlayer(3, arenaWidth * 0.77, arenaHeight * 0.68, Number(weaponThree.value), mode === "ai")]
          : [])
      ],
      obstacles: mode === "local"
        ? [
            { x: 0.47, y: 0.38, w: 0.06, h: 0.24 },
            { x: 0.12, y: 0.22, w: 0.14, h: 0.035 },
            { x: 0.74, y: 0.22, w: 0.14, h: 0.035 },
            { x: 0.12, y: 0.72, w: 0.14, h: 0.035 },
            { x: 0.74, y: 0.72, w: 0.14, h: 0.035 }
          ]
        : mode === "ai" && difficultySelect.value === "nuclear"
        ? [
            { x: 0.34, y: 0.28, w: 0.018, h: 0.27 },
            { x: 0.66, y: 0.45, w: 0.018, h: 0.27 },
            { x: 0.43, y: 0.48, w: 0.19, h: 0.018 }
          ]
        : []
    };
    game.players[1].difficulty = selectedDifficulty;
    if (game.players[2]) game.players[2].difficulty = selectedDifficulty;
    pressed.clear();
    updateHud();
    lastTime = performance.now();
    gameFrame = requestAnimationFrame(tick);
  }

  function backToMenu() {
    cancelAnimationFrame(gameFrame);
    if (onlineSession) stopOnlineRoom();
    game = null;
    document.getElementById("key-guide-modal").hidden = true;
    pendingKeyGuideStart = null;
    pressed.clear();
    gameScreen.hidden = true;
    intro.hidden = false;
    onlinePanel.hidden = true;
    modeCards.hidden = false;
    aiSettings.hidden = false;
    weaponSetup.hidden = false;
    introFoot.hidden = false;
    document.getElementById("room-details").hidden = true;
    document.getElementById("room-create").disabled = false;
    document.getElementById("room-join").disabled = false;
    document.getElementById("host-start").hidden = false;
    document.getElementById("host-start").disabled = true;
    document.getElementById("play-again").hidden = false;
    document.getElementById("result-menu").textContent = "메뉴로 돌아가기";
    controlsRow.innerHTML = localControlsMarkup;
  }

  function onlineControlsMarkup(role) {
    const self = role === "host" ? "PLAYER 1 · HOST" : "PLAYER 2 · YOU";
    const peer = role === "host" ? "PLAYER 2 · PEER" : "PLAYER 1 · HOST";
    return [self, peer].map(label => `<div class="control-group"><span class="control-player"><i class="${label === self ? "p1-key-dot" : "p2-key-dot"}"></i>${label}</span><span class="keycap">W</span><span class="keycap">A</span><span class="keycap">S</span><span class="keycap">D</span><span class="control-caption">이동</span><span class="keycap key-action keycap-space">SPACE</span><span class="control-caption">공격</span><span class="keycap key-skill">G</span><span class="control-caption">대시</span><span class="keycap">P</span><span class="control-caption">피해 -50%</span><span class="keycap">I</span><span class="control-caption">패링</span></div>`).join("");
  }

  function singlePlayerControlsMarkup(twoAIs) {
    const aiLabel = twoAIs ? "NOVA-1 · NOVA-2 AI" : "NOVA · AI";
    return `<div class="control-group"><span class="control-player"><i class="p1-key-dot"></i>PLAYER 1</span><span class="keycap">W</span><span class="keycap">A</span><span class="keycap">S</span><span class="keycap">D</span><span class="control-caption">이동</span><span class="keycap key-action keycap-space">SPACE</span><span class="control-caption">공격</span><span class="keycap key-skill">G</span><span class="control-caption">대시</span><span class="keycap">P</span><span class="control-caption">피해 -50%</span><span class="keycap">I</span><span class="control-caption">패링</span></div><div class="control-group"><span class="control-player"><i class="p2-key-dot"></i>${aiLabel}</span></div>`;
  }

  function localThreePlayerControlsMarkup() {
    return `${localControlsMarkup}<div class="control-group"><span class="control-player"><i class="p3-dot"></i>PLAYER 3</span><span class="keycap">↑</span><span class="keycap">←</span><span class="keycap">↓</span><span class="keycap">→</span><span class="control-caption">이동</span><span class="keycap key-action">ENTER</span><span class="control-caption">공격</span><span class="keycap key-skill">R SHIFT</span><span class="control-caption">대시</span><span class="keycap">DEL</span><span class="control-caption">피해 -50%</span><span class="keycap">END</span><span class="control-caption">패링</span></div>`;
  }

  function localTwoPlayerControlsMarkup() {
    return `<div class="control-group"><span class="control-player"><i class="p1-key-dot"></i>PLAYER 1</span><span class="keycap">W</span><span class="keycap">A</span><span class="keycap">S</span><span class="keycap">D</span><span class="control-caption">이동</span><span class="keycap key-action keycap-space">SPACE</span><span class="control-caption">공격</span><span class="keycap key-skill">G</span><span class="control-caption">대시</span><span class="keycap">3</span><span class="control-caption">피해 -50%</span><span class="keycap">4</span><span class="control-caption">패링</span></div><div class="control-group"><span class="control-player"><i class="p2-key-dot"></i>PLAYER 2</span><span class="keycap">I</span><span class="keycap">J</span><span class="keycap">K</span><span class="keycap">L</span><span class="control-caption">이동</span><span class="keycap key-action">O</span><span class="control-caption">공격</span><span class="keycap key-skill">P</span><span class="control-caption">대시</span><span class="keycap">7</span><span class="control-caption">패링</span></div>`;
  }

  document.getElementById("back-button").addEventListener("click", backToMenu);
  document.getElementById("result-menu").addEventListener("click", backToMenu);
  document.getElementById("play-again").addEventListener("click", () => openKeyGuide(game ? game.mode : "ai"));

  const keyBindings = {
    w: [0, -1, 0], a: [0, 0, -1], s: [0, 1, 0], d: [0, 0, 1],
    i: [1, -1, 0], j: [1, 0, -1], k: [1, 1, 0], l: [1, 0, 1]
  };
  window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();
    const attackKey = event.code === "Space";
    const p3AttackKey = event.code === "Enter";
    const p3DashKey = event.code === "ShiftRight";
    const p3DefenseKey = event.code === "Delete";
    const p3ParryKey = event.code === "End";
    const p3MovementKey = ["ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"].includes(event.code);
    if (attackKey || p3AttackKey || p3DashKey || p3DefenseKey || p3ParryKey || p3MovementKey ||
        ["w", "a", "s", "d", "i", "j", "k", "l", "f", "g", "o", "p", "3", "4", "7"].includes(key)) event.preventDefault();
    if (event.repeat) return;
    pressed.add(key);
    if (!game || game.over) return;
    const remoteGuest = game.mode === "online" && game.role === "guest";
    const usesNewDefenseKeys = game.mode === "ai" || game.mode === "online";
    const defenseKey = usesNewDefenseKeys ? "p" : "3";
    const parryKey = usesNewDefenseKeys ? "i" : "4";
    if (remoteGuest && key === defenseKey) {
      onlineActionSequences.defense += 1;
      event.preventDefault();
    }
    if (remoteGuest && attackKey) {
      onlineActionSequences.attack += 1;
      event.preventDefault();
    }
    if (remoteGuest && key === "g") {
      onlineActionSequences.skill += 1;
      event.preventDefault();
    }
    if (remoteGuest && key === parryKey) {
      onlineActionSequences.parry += 1;
      event.preventDefault();
    }
    if (attackKey && !remoteGuest) {
      const target = findNearestOpponent(game.players[0]);
      if (target) attack(game.players[0], target);
    }
    if (key === "o" && game.mode === "local") {
      const target = findNearestOpponent(game.players[1]);
      if (target) attack(game.players[1], target);
    }
    if (p3AttackKey && game.mode === "local" && game.players[2]) {
      const target = findNearestOpponent(game.players[2]);
      if (target) attack(game.players[2], target);
    }
    if (key === "g" && !remoteGuest) dash(game.players[0]);
    if (key === "p" && game.mode === "local") dash(game.players[1]);
    if (p3DashKey && game.mode === "local" && game.players[2]) dash(game.players[2]);
    if (key === defenseKey && !remoteGuest) activateDamageReduction(game.players[0]);
    if (key === parryKey && !remoteGuest) activateParry(game.players[0]);
    if (key === "7" && game.mode === "local") activateParry(game.players[1]);
    if (p3DefenseKey && game.mode === "local" && game.players[2]) activateDamageReduction(game.players[2]);
    if (p3ParryKey && game.mode === "local" && game.players[2]) activateParry(game.players[2]);
  });
  window.addEventListener("keyup", event => pressed.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => pressed.clear());
  window.addEventListener("resize", () => { resizeSky(); if (game) resizeArena(); });

  function toggleSound() {
    soundOn = !soundOn;
    document.getElementById("sound-label").textContent = soundOn ? "SOUND ON" : "SOUND OFF";
    document.querySelectorAll(".game-sound span").forEach(label => { label.textContent = soundOn ? "SOUND ON" : "SOUND OFF"; });
    if (soundOn && !audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) audioContext = new AudioContextClass();
    }
    if (soundOn && audioContext && audioContext.state === "suspended") audioContext.resume();
  }
  document.getElementById("sound-toggle").addEventListener("click", toggleSound);
  document.getElementById("sound-toggle-game").addEventListener("click", toggleSound);

  function playTone(frequency, duration, type, volume) {
    if (!soundOn || !audioContext) return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type || "sine";
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    gain.gain.setValueAtTime(volume || 0.035, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  }

  function activateParry(player) {
    if (!game || game.over || player.parryCooldown > 0) return;
    player.parryTime = 0.28;
    player.parryCooldown = 2;
    playTone(520, 0.08, "square", 0.035);
  }

  function activateDamageReduction(player) {
    if (!game || game.over) return;
    player.damageReductionTime = 2;
    if (player.isAI) player.damageReductionCooldown = 7;
    playTone(260, 0.14, "sine", 0.04);
  }

  function findNearestOpponent(player) {
    if (!game || !player) return null;
    if (player.isAI && game.mode === "ai") {
      const human = game.players.find(candidate => candidate.id === 1 && candidate.health > 0);
      if (human) return human;
    }
    let nearest = null;
    let nearestDistance = Infinity;
    for (const candidate of game.players) {
      if (candidate === player || candidate.health <= 0) continue;
      const distance = Math.hypot(candidate.x - player.x, candidate.y - player.y);
      if (distance < nearestDistance) {
        nearest = candidate;
        nearestDistance = distance;
      }
    }
    return nearest;
  }

  function getObstacleRect(obstacle) {
    return {
      x: obstacle.x * arenaWidth,
      y: obstacle.y * arenaHeight,
      w: obstacle.w * arenaWidth,
      h: obstacle.h * arenaHeight
    };
  }

  function circleIntersectsObstacle(x, y, radius) {
    if (!game) return false;
    return game.obstacles.some(obstacle => {
      const rect = getObstacleRect(obstacle);
      const closestX = Math.max(rect.x, Math.min(x, rect.x + rect.w));
      const closestY = Math.max(rect.y, Math.min(y, rect.y + rect.h));
      return Math.hypot(x - closestX, y - closestY) < radius;
    });
  }

  function resolveObstacleCollision(player) {
    for (const obstacle of game.obstacles || []) {
      const rect = getObstacleRect(obstacle);
      const radius = 19;
      const closestX = Math.max(rect.x, Math.min(player.x, rect.x + rect.w));
      const closestY = Math.max(rect.y, Math.min(player.y, rect.y + rect.h));
      const dx = player.x - closestX;
      const dy = player.y - closestY;
      const distance = Math.hypot(dx, dy);
      if (distance < radius) {
        if (distance > 0) {
          player.x = closestX + dx / distance * radius;
          player.y = closestY + dy / distance * radius;
        } else {
          const toLeft = player.x - rect.x;
          const toRight = rect.x + rect.w - player.x;
          const toTop = player.y - rect.y;
          const toBottom = rect.y + rect.h - player.y;
          const minimum = Math.min(toLeft, toRight, toTop, toBottom);
          if (minimum === toLeft) player.x = rect.x - radius;
          else if (minimum === toRight) player.x = rect.x + rect.w + radius;
          else if (minimum === toTop) player.y = rect.y - radius;
          else player.y = rect.y + rect.h + radius;
        }
      }
    }
  }

  function segmentIntersectsObstacle(x1, y1, x2, y2) {
    if (!game) return false;
    return game.obstacles.some(obstacle => {
      const rect = getObstacleRect(obstacle);
      const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 8);
      for (let i = 0; i <= steps; i++) {
        const t = i / (steps || 1);
        const x = x1 + (x2 - x1) * t;
        const y = y1 + (y2 - y1) * t;
        if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) return true;
      }
      return false;
    });
  }

  function dash(player, input) {
    if (player.dashCooldown > 0) return;
    let dx = 0;
    let dy = 0;
    if (input) {
      dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    } else if (player.id === 1 || game.mode === "online") {
      dx = (pressed.has("d") ? 1 : 0) - (pressed.has("a") ? 1 : 0);
      dy = (pressed.has("s") ? 1 : 0) - (pressed.has("w") ? 1 : 0);
    } else if (player.id === 2) {
      dx = (pressed.has("l") ? 1 : 0) - (pressed.has("j") ? 1 : 0);
      dy = (pressed.has("k") ? 1 : 0) - (pressed.has("i") ? 1 : 0);
    } else {
      dx = (pressed.has("arrowright") ? 1 : 0) - (pressed.has("arrowleft") ? 1 : 0);
      dy = (pressed.has("arrowdown") ? 1 : 0) - (pressed.has("arrowup") ? 1 : 0);
    }
    if (!dx && !dy) {
      dx = Math.cos(player.angle);
      dy = Math.sin(player.angle);
    }
    const length = Math.hypot(dx, dy) || 1;
    player.vx = dx / length * 625;
    player.vy = dy / length * 625;
    player.dashTime = 0.17;
    player.dashCooldown = 2.4;
    player.invulnerable = 0.24;
    playTone(340, 0.11, "triangle", 0.045);
  }

  function attack(player, opponent) {
    if (player.cooldown > 0 || !game || game.over || !opponent || opponent.health <= 0) return;
    const weapon = player.weapon;
    const aiDifficulty = player.id === 2 && game.mode === "ai" ? game.difficulty : null;
    player.cooldown = weapon.cooldown * (aiDifficulty ? aiDifficulty.cooldownScale : 1);
    player.angle = Math.atan2(opponent.y - player.y, opponent.x - player.x) + (aiDifficulty ? (Math.random() - 0.5) * aiDifficulty.aimError : 0);
    if (weapon.name === "빔 캐논") {
      const dx = Math.cos(player.angle);
      const dy = Math.sin(player.angle);
      const projection = (opponent.x - player.x) * dx + (opponent.y - player.y) * dy;
      const lateral = Math.abs((opponent.x - player.x) * dy - (opponent.y - player.y) * dx);
      game.beams.push({ x: player.x, y: player.y, angle: player.angle, life: 0.16, color: weapon.color });
      if (projection > 0 && projection < weapon.range && lateral < 22 &&
          !segmentIntersectsObstacle(player.x, player.y, opponent.x, opponent.y)) hitPlayer(opponent, weapon.damage, player, false);
      playTone(620, 0.11, "sawtooth", 0.025);
      return;
    }
    if (weapon.speed === 0) {
      const distance = Math.hypot(opponent.x - player.x, opponent.y - player.y);
      const facing = Math.cos(player.angle) * (opponent.x - player.x) + Math.sin(player.angle) * (opponent.y - player.y);
      if (distance <= weapon.range + 22 && facing > -8 &&
          !segmentIntersectsObstacle(player.x, player.y, opponent.x, opponent.y)) {
        hitPlayer(opponent, weapon.damage, player, false);
        if (weapon.name === "트윈 대거") {
          window.setTimeout(() => {
            if (game && !game.over && Math.hypot(opponent.x - player.x, opponent.y - player.y) <= weapon.range + 30) hitPlayer(opponent, weapon.damage * 0.65, player, false);
          }, 120);
        }
      }
      burst(player.x + Math.cos(player.angle) * Math.min(distance, weapon.range), player.y + Math.sin(player.angle) * Math.min(distance, weapon.range), weapon.color, 9);
      playTone(weapon.name === "혜성 해머" ? 110 : 220, 0.12, "triangle", 0.04);
      return;
    }
    for (let i = 0; i < weapon.shots; i++) {
      const angle = player.angle + (Math.random() - 0.5) * weapon.spread;
      game.projectiles.push({
        x: player.x + Math.cos(angle) * 20,
        y: player.y + Math.sin(angle) * 20,
        vx: Math.cos(angle) * weapon.speed,
        vy: Math.sin(angle) * weapon.speed,
        damage: weapon.damage,
        radius: weapon.radius,
        color: weapon.color,
        range: weapon.range,
        travelled: 0,
        owner: player.id,
        slow: weapon.name === "서리 지팡이"
      });
    }
    playTone(weapon.name === "레일 랜스" ? 180 : 420 + Math.random() * 150, 0.08, weapon.name === "레일 랜스" ? "sawtooth" : "triangle", 0.025);
  }

  function hitPlayer(target, damage, attacker, slow) {
    if (target.health <= 0 || target.invulnerable > 0 || game.over) return;
    if (target.parryTime > 0) {
      const counterDamage = attacker.dashTime > 0 ? 28 : 18;
      target.parryTime = 0;
      target.invulnerable = 0.18;
      target.combo = target.comboTime > 0 ? target.combo + 1 : 1;
      target.comboTime = 2;
      burst(attacker.x, attacker.y, "#fff2a8", 16);
      hitPlayer(attacker, counterDamage, target, false);
      playTone(760, 0.12, "triangle", 0.055);
      return;
    }
    if (attacker) {
      attacker.combo = attacker.comboTime > 0 ? attacker.combo + 1 : 1;
      attacker.comboTime = 2;
      const weaponIndex = weapons.indexOf(attacker.weapon);
      if (weaponIndex >= 0) {
        progress.weaponMastery[weaponIndex] = Math.min(1000, (progress.weaponMastery[weaponIndex] || 0) + 1);
        saveProgress();
      }
    }
    if (target.id === 1 && progress.armorOwned && progress.armorDurability > 0) {
      progress.armorDurability = Math.max(0, progress.armorDurability - 1);
      if (progress.armorDurability === 0) {
        progress.armorOwned = false;
        target.armorReduction = 0;
      }
      saveProgress();
      renderProgress();
    }
    let reduction = target.armorReduction || 0;
    if (target.damageReductionTime > 0) reduction = 1 - (1 - reduction) * 0.5;
    const comboBonus = attacker ? 1 + Math.min(0.5, Math.max(0, attacker.combo - 1) * 0.05) : 1;
    const weaponIndex = attacker ? weapons.indexOf(attacker.weapon) : -1;
    const masteryLevel = weaponIndex >= 0 ? Math.min(10, Math.floor((progress.weaponMastery[weaponIndex] || 0) / 100)) : 0;
    const masteryBonus = 1 + masteryLevel * 0.01;
    const reducedDamage = damage * comboBonus * masteryBonus * (1 - reduction);
    target.health = Math.max(0, target.health - reducedDamage);
    target.hitFlash = 0.14;
    const angle = attacker ? Math.atan2(target.y - attacker.y, target.x - attacker.x) : 0;
    target.vx += Math.cos(angle) * 95;
    target.vy += Math.sin(angle) * 95;
    if (slow) target.slowTime = 0.8;
    burst(target.x, target.y, target.id === 1 ? "#66f1df" : "#ff6d9e", 11);
    game.screenShake = 3;
    updateHud();
    playTone(90, 0.09, "square", 0.025);
    if (target.health <= 0) {
      const survivors = game.players.filter(player => player.health > 0);
      if (survivors.length <= 1) finishMatch(survivors[0] || null);
    }
  }

  function burst(x, y, color, count) {
    if (!game) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 25 + Math.random() * 170;
      game.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 0.25 + Math.random() * 0.35, maxLife: 0.6, color, size: 1 + Math.random() * 2.5 });
    }
  }

  function updateHud() {
    if (!game) return;
    game.players.forEach(player => {
      const prefix = `p${player.id}`;
      document.getElementById(`${prefix}-health`).style.width = `${(player.health / player.maxHealth) * 100}%`;
      document.getElementById(`${prefix}-health-text`).textContent = String(Math.ceil(player.health));
      const cooldown = document.getElementById(`${prefix}-cooldown`);
      if (player.parryTime > 0) cooldown.textContent = "PARRY!";
      else if (player.damageReductionTime > 0) cooldown.textContent = `GUARD ${player.damageReductionTime.toFixed(1)}s`;
      else if (player.combo >= 3) cooldown.textContent = `COMBO x${player.combo}`;
      else cooldown.textContent = player.dashCooldown <= 0 ? "DASH READY" : `DASH ${player.dashCooldown.toFixed(1)}s`;
    });
    document.querySelector("#round-clock span").textContent = String(Math.ceil(game.time));
  }

  function finishMatch(winner) {
    if (!game || game.over) return;
    game.over = true;
    game.winnerId = winner ? winner.id : null;
    const localPlayerId = game.mode === "online" && game.role === "guest" ? 2 : 1;
    const playerWon = Boolean(winner && winner.id === localPlayerId);
    const result = !winner ? "draw" : playerWon ? "win" : "loss";
    const earnedXp = game.mode === "ai" && playerWon ? game.difficulty.reward : 0;
    progress.matches += 1;
    if (result === "win") progress.wins += 1;
    if (result === "loss") progress.losses += 1;
    progress.xp += earnedXp;
    progress.history.push({
      date: new Date().toISOString(),
      mode: game.mode,
      difficulty: game.mode === "ai" ? game.difficulty.name : "",
      result,
      xp: earnedXp
    });
    saveProgress();
    renderProgress();
    const title = document.getElementById("result-title");
    const xpEarned = document.getElementById("xp-earned");
    if (game.mode === "ai") {
      xpEarned.hidden = false;
      xpEarned.textContent = earnedXp ? `+${earnedXp} XP 획득 · AI ${game.difficulty.name} 승리 보상` : `AI를 이기면 ${game.difficulty.reward} XP를 획득합니다.`;
    } else {
      xpEarned.hidden = true;
    }
    if (game.mode === "online" && winner) {
      title.textContent = playerWon ? "YOU WIN" : "YOU LOSE";
      document.getElementById("result-copy").textContent = playerWon ? "멋진 승리입니다!" : "아쉽지만 좋은 승부였어요. 다시 도전해 보세요.";
    } else if (!winner) {
      title.textContent = "DRAW";
      document.getElementById("result-copy").textContent = "팽팽한 승부! 다시 한번 겨뤄 보세요.";
    } else {
      const winnerName = winner.id === 1 ? "PLAYER 1" : winner.isAI ? `NOVA-${winner.id - 1}` : `PLAYER ${winner.id}`;
      title.textContent = `${winnerName} WINS`;
      document.getElementById("result-copy").textContent = winner.id === 1 ? "완벽한 승리! 실력이 빛났어요." : "아쉽지만 좋은 승부였어요. 다시 도전해 보세요.";
    }
    document.getElementById("result-kicker").textContent = game.time <= 0 ? "TIME IS UP" : "MATCH COMPLETE";
    document.getElementById("round-overlay").hidden = false;
    playTone(winner && winner.id === 1 ? 660 : 240, 0.4, "triangle", 0.04);
  }

  function updateAI(dt, player, opponent) {
    opponent = findNearestOpponent(player);
    if (!opponent || player.health <= 0) return;
    const difficulty = player.difficulty || difficulties.normal;
    player.aiDecision -= dt;
    if (player.aiDecision <= 0) {
      const dx = opponent.x - player.x;
      const dy = opponent.y - player.y;
      const distance = Math.hypot(dx, dy);
      const melee = player.weapon.name === "트윈 대거" || player.weapon.name === "혜성 해머";
      const desired = melee ? player.weapon.range * 0.68 : Math.min(player.weapon.range * 0.55, 260);
      let moveX = 0;
      let moveY = 0;
      if (distance > desired + 28) { moveX = dx / (distance || 1); moveY = dy / (distance || 1); }
      else if (distance < desired - 48 && !melee) { moveX = -dx / (distance || 1); moveY = -dy / (distance || 1); }
      const strafe = Math.random() > 0.5 ? 1 : -1;
      player.aiMoveX = moveX - dy / (distance || 1) * 0.38 * strafe;
      player.aiMoveY = moveY + dx / (distance || 1) * 0.38 * strafe;
      if (segmentIntersectsObstacle(player.x, player.y, opponent.x, opponent.y)) {
        player.aiMoveX = -dy / (distance || 1) * strafe;
        player.aiMoveY = dx / (distance || 1) * strafe;
      }
      player.aiDecision = difficulty.reactionMin + Math.random() * difficulty.reactionRange;
      if (player.damageReductionCooldown <= 0 && player.damageReductionTime <= 0 &&
          (distance < 180 || player.health < player.maxHealth * 0.55) &&
          Math.random() < difficulty.dashChance) {
        activateDamageReduction(player);
      }
      if (player.parryCooldown <= 0 && distance < 95 &&
          Math.random() < difficulty.dashChance * 0.7) {
        activateParry(player);
      }
      if (distance < player.weapon.range * difficulty.attackRange &&
          !segmentIntersectsObstacle(player.x, player.y, opponent.x, opponent.y)) attack(player, opponent);
      if (distance < 135 && player.dashCooldown <= 0 && Math.random() < difficulty.dashChance) {
        const away = Math.atan2(player.y - opponent.y, player.x - opponent.x);
        player.vx = Math.cos(away) * 590;
        player.vy = Math.sin(away) * 590;
        player.dashTime = 0.16;
        player.dashCooldown = 2.7;
        player.invulnerable = 0.22;
      }
    }
  }

  function tick(now) {
    if (!game || game.over) return;
    const dt = Math.min((now - lastTime) / 1000, 0.04);
    lastTime = now;
    if (game.mode === "online" && game.role === "guest") {
      drawArena();
      updateHud();
      gameFrame = requestAnimationFrame(tick);
      return;
    }
    game.time = Math.max(0, game.time - dt);
    updateGame(dt);
    drawArena();
    updateHud();
    if (game.time <= 0) {
      const survivors = game.players.filter(player => player.health > 0);
      const contenders = survivors.length ? survivors : game.players;
      const highestHealth = Math.max(...contenders.map(player => player.health));
      const leaders = contenders.filter(player => player.health === highestHealth);
      finishMatch(leaders.length === 1 ? leaders[0] : null);
      drawArena();
      return;
    }
    gameFrame = requestAnimationFrame(tick);
  }

  function updateGame(dt) {
    const [first, second] = game.players;
    if (game.mode === "ai") game.players.filter(player => player.isAI).forEach(player => updateAI(dt, player, first));
    if (game.mode === "online" && game.role === "host") {
      const input = game.remoteInput || {};
      if (input.attackSeq > game.remotePrevious.attackSeq) attack(second, first);
      if (input.skillSeq > game.remotePrevious.skillSeq) dash(second, input);
      if (input.defenseSeq > game.remotePrevious.defenseSeq) activateDamageReduction(second);
      if (input.parrySeq > game.remotePrevious.parrySeq) activateParry(second);
      game.remotePrevious = { attackSeq: input.attackSeq || 0, skillSeq: input.skillSeq || 0, defenseSeq: input.defenseSeq || 0, parrySeq: input.parrySeq || 0 };
    }
    for (const player of game.players) {
      if (player.health <= 0) continue;
      player.cooldown = Math.max(0, player.cooldown - dt);
      player.dashCooldown = Math.max(0, player.dashCooldown - dt);
      player.dashTime = Math.max(0, player.dashTime - dt);
      player.damageReductionTime = Math.max(0, player.damageReductionTime - dt);
      player.damageReductionCooldown = Math.max(0, player.damageReductionCooldown - dt);
      player.parryTime = Math.max(0, player.parryTime - dt);
      player.parryCooldown = Math.max(0, player.parryCooldown - dt);
      player.comboTime = Math.max(0, player.comboTime - dt);
      if (player.comboTime <= 0) player.combo = 0;
      player.invulnerable = Math.max(0, player.invulnerable - dt);
      player.slowTime = Math.max(0, player.slowTime - dt);
      player.hitFlash = Math.max(0, player.hitFlash - dt);
      let dx = 0;
      let dy = 0;
      if (player.id === 1) {
        dx = (pressed.has("d") ? 1 : 0) - (pressed.has("a") ? 1 : 0);
        dy = (pressed.has("s") ? 1 : 0) - (pressed.has("w") ? 1 : 0);
      } else if (game.mode === "local" && player.id === 3) {
        dx = (pressed.has("arrowright") ? 1 : 0) - (pressed.has("arrowleft") ? 1 : 0);
        dy = (pressed.has("arrowdown") ? 1 : 0) - (pressed.has("arrowup") ? 1 : 0);
      } else if (game.mode === "local") {
        dx = (pressed.has("l") ? 1 : 0) - (pressed.has("j") ? 1 : 0);
        dy = (pressed.has("k") ? 1 : 0) - (pressed.has("i") ? 1 : 0);
      } else if (game.mode === "online" && game.role === "host") {
        const input = game.remoteInput || {};
        dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      } else {
        dx = player.aiMoveX;
        dy = player.aiMoveY;
      }
      const magnitude = Math.hypot(dx, dy);
      if (magnitude > 0) {
        dx /= magnitude;
        dy /= magnitude;
      }
      const target = findNearestOpponent(player);
      if (target) player.angle = Math.atan2(target.y - player.y, target.x - player.x);
      if (player.dashTime <= 0) {
        const aiSpeed = player.isAI ? player.difficulty.movementSpeed : 205;
        const speed = player.slowTime > 0 ? 145 : aiSpeed;
        player.vx += (dx * speed - player.vx) * Math.min(1, dt * 12);
        player.vy += (dy * speed - player.vy) * Math.min(1, dt * 12);
      }
      player.x += player.vx * dt;
      player.y += player.vy * dt;
      player.vx *= Math.pow(0.07, dt);
      player.vy *= Math.pow(0.07, dt);
      player.x = Math.min(Math.max(player.x, 30), arenaWidth - 30);
      player.y = Math.min(Math.max(player.y, 89), arenaHeight - 30);
      resolveObstacleCollision(player);
    }
    for (let i = 0; i < game.players.length; i++) {
      for (let j = i + 1; j < game.players.length; j++) {
        const firstPlayer = game.players[i];
        const secondPlayer = game.players[j];
        if (firstPlayer.health <= 0 || secondPlayer.health <= 0) continue;
        const dx = secondPlayer.x - firstPlayer.x;
        const dy = secondPlayer.y - firstPlayer.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 38 && distance > 0) {
          const overlap = (38 - distance) / 2;
          firstPlayer.x -= dx / distance * overlap;
          firstPlayer.y -= dy / distance * overlap;
          secondPlayer.x += dx / distance * overlap;
          secondPlayer.y += dy / distance * overlap;
        }
      }
    }
    for (let i = game.projectiles.length - 1; i >= 0; i--) {
      const projectile = game.projectiles[i];
      const stepX = projectile.vx * dt;
      const stepY = projectile.vy * dt;
      projectile.x += stepX;
      projectile.y += stepY;
      projectile.travelled += Math.hypot(stepX, stepY);
      const attacker = game.players.find(player => player.id === projectile.owner);
      if (circleIntersectsObstacle(projectile.x, projectile.y, projectile.radius)) {
        burst(projectile.x, projectile.y, projectile.color, 5);
        game.projectiles.splice(i, 1);
        continue;
      }
      const target = game.players.find(player =>
        player.id !== projectile.owner &&
        player.health > 0 &&
        (!(attacker && attacker.isAI && game.mode === "ai") || player.id === 1) &&
        Math.hypot(projectile.x - player.x, projectile.y - player.y) < projectile.radius + 16
      );
      if (target) {
        hitPlayer(target, projectile.damage, attacker, projectile.slow);
        game.projectiles.splice(i, 1);
        continue;
      }
      if (projectile.travelled >= projectile.range || projectile.x < 0 || projectile.x > arenaWidth || projectile.y < 0 || projectile.y > arenaHeight) game.projectiles.splice(i, 1);
    }
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const particle = game.particles[i];
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 0.95;
      particle.vy *= 0.95;
      if (particle.life <= 0) game.particles.splice(i, 1);
    }
    for (let i = game.beams.length - 1; i >= 0; i--) {
      game.beams[i].life -= dt;
      if (game.beams[i].life <= 0) game.beams.splice(i, 1);
    }
    game.screenShake = Math.max(0, game.screenShake - dt * 18);
  }

  function drawArena() {
    if (!game) return;
    const width = arenaWidth;
    const height = arenaHeight;
    ctx.clearRect(0, 0, width, height);
    const background = ctx.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, "#111a30");
    background.addColorStop(0.52, "#0b1326");
    background.addColorStop(1, "#171329");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    const glow = ctx.createRadialGradient(width * 0.5, height * 0.53, 10, width * 0.5, height * 0.53, width * 0.62);
    glow.addColorStop(0, "rgba(48, 74, 113, .16)");
    glow.addColorStop(1, "rgba(5, 8, 18, .28)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    if (game.screenShake > 0) ctx.translate((Math.random() - 0.5) * game.screenShake, (Math.random() - 0.5) * game.screenShake);
    ctx.strokeStyle = "rgba(133, 165, 211, .075)";
    ctx.lineWidth = 1;
    const grid = 42;
    for (let x = 0; x < width; x += grid) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
    for (let y = 0; y < height; y += grid) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
    ctx.setLineDash([5, 9]);
    ctx.strokeStyle = "rgba(179, 191, 226, .13)";
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(166, 190, 225, .25)";
    ctx.strokeRect(17, 17, width - 34, height - 34);
    for (const obstacle of game.obstacles || []) {
      const rect = getObstacleRect(obstacle);
      ctx.save();
      ctx.fillStyle = "rgba(109, 125, 170, .16)";
      ctx.strokeStyle = "rgba(170, 196, 227, .48)";
      ctx.lineWidth = 2;
      ctx.shadowBlur = 14;
      ctx.shadowColor = "rgba(102, 241, 223, .18)";
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      ctx.restore();
    }
    for (const projectile of game.projectiles) {
      ctx.shadowBlur = 13;
      ctx.shadowColor = projectile.color;
      ctx.fillStyle = projectile.color;
      ctx.beginPath();
      ctx.arc(projectile.x, projectile.y, projectile.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    for (const beam of game.beams) {
      const alpha = Math.min(1, beam.life / 0.16);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = beam.color;
      ctx.lineWidth = 12;
      ctx.shadowBlur = 24;
      ctx.shadowColor = beam.color;
      ctx.beginPath();
      ctx.moveTo(beam.x, beam.y);
      ctx.lineTo(beam.x + Math.cos(beam.angle) * width, beam.y + Math.sin(beam.angle) * width);
      ctx.stroke();
      ctx.strokeStyle = "#fff6cf";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    for (const player of game.players) {
      if (player.health > 0) drawPlayer(player);
    }
    for (const particle of game.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawPlayer(player) {
    const color = player.id === 1 ? "#66f1df" : player.id === 2 ? "#ff6d9e" : "#c5a1ff";
    const dimColor = player.id === 1 ? "rgba(102, 241, 223, .12)" : player.id === 2 ? "rgba(255, 109, 158, .12)" : "rgba(197, 161, 255, .12)";
    ctx.save();
    ctx.translate(player.x, player.y);
    if (player.parryTime > 0) {
      ctx.strokeStyle = "#fff2a8";
      ctx.lineWidth = 4;
      ctx.shadowBlur = 20;
      ctx.shadowColor = "#fff2a8";
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    if (player.damageReductionTime > 0) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.75 + Math.sin(performance.now() * 0.012) * 0.15;
      ctx.lineWidth = 3;
      ctx.shadowBlur = 18;
      ctx.shadowColor = color;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 26) % 2 === 0) ctx.globalAlpha = 0.45;
    ctx.fillStyle = dimColor;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 18;
    ctx.shadowColor = player.hitFlash > 0 ? "#fff" : color;
    ctx.fillStyle = player.hitFlash > 0 ? "#fff" : color;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#101528";
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(player.angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(5, -4);
    ctx.lineTo(5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#dfe6f5";
    ctx.font = "9px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(player.isAI ? `NOVA-${player.id - 1}` : `P${player.id}`, player.x, player.y + 43);
  }

  resizeSky();
  drawSky();
  window.addEventListener("load", resizeSky, { once: true });
})();
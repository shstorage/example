// ===== 경품 정의 =====
const prizeList = [
  { key: "spam", label: "스팸" },
  { key: "body", label: "바디케어" },
  { key: "lutein", label: "루테인" },
  { key: "rice", label: "오대쌀" },
  { key: "imvita", label: "아임비타" },
  { key: "pork", label: "흑돼지" },
  { key: "beef", label: "한우" },
  { key: "airpods", label: "에어팟프로" },
  { key: "ipad", label: "아이패드미니" },
  { key: "tissue", label: "각티슈" },
];

const prizeKeys = prizeList.map((p) => p.key);

// ✅ 추첨현황에 포함할 경품들 (스팸~흑돼지, 한우 제외)
const summaryPrizeKeys = [
  "spam",
  "body",
  "lutein",
  "rice",
  "imvita",
  "pork",
];


// 로또볼 연출을 적용할 경품 (에어팟프로, 아이패드미니)
const lottoPrizeKeys = ["airpods", "ipad"];

// 기본값(경품별 인원) – totalParticipants는 건드리지 않음
const defaultCounts = {
  spam: 30,
  body: 20,
  lutein: 10,
  rice: 10,
  imvita: 10,
  pork: 10,
  beef: 10,
  airpods: 1,
  ipad: 1,
  tissue: 230,
};

// ===== 공통 DOM =====
const totalInput = document.getElementById("totalParticipants");
const setupBtn = document.getElementById("setupBtn");
const resetBtn = document.getElementById("resetBtn");
const defaultBtn = document.getElementById("defaultBtn");
const setupStatus = document.getElementById("setupStatus");
const globalProgress = document.getElementById("globalProgress");
const restartBtn = document.getElementById("btn-restart");

// ✅ 추첨현황 컨테이너
const summaryContainer = document.getElementById("summaryContainer");

// 경품별 DOM 맵
const rankInputs = {};
const quotaEls = {};
const winnersDisplay = {};
const rankStatusEls = {};
const drawBtns = {};
const nextBtns = {};
const lottoWrappers = {};

prizeList.forEach((p) => {
  rankInputs[p.key] = document.getElementById(`count-${p.key}`);
  quotaEls[p.key] = document.getElementById(`quota-${p.key}`);
  winnersDisplay[p.key] = document.getElementById(`winners-${p.key}`);
  rankStatusEls[p.key] = document.getElementById(`status-prize-${p.key}`);
  drawBtns[p.key] = document.getElementById(`btn-draw-${p.key}`);
  nextBtns[p.key] = document.getElementById(`btn-next-${p.key}`);

  const lottoEl = document.getElementById(`lotto-wrapper-${p.key}`);
  if (lottoEl) lottoWrappers[p.key] = lottoEl;
});

const steps = document.querySelectorAll(".step");

// 탭 네비게이션
const rankNav = document.getElementById("rankNav");
const rankTabs = Array.from(document.querySelectorAll(".rank-tab"));

// "설정 화면으로" 버튼들
const toSetupBtns = document.querySelectorAll(".btn-to-setup");

// ===== 상태 =====
let totalParticipants = 0;
let remainingNumbers = [];
let winnerCounts = {};
let winners = {};
let currentKey = null;
let lottoAnimating = false;

// ===== 이벤트 연결 =====
setupBtn.addEventListener("click", handleSetup);
resetBtn.addEventListener("click", resetAll);
defaultBtn.addEventListener("click", applyDefaultCounts);
restartBtn && restartBtn.addEventListener("click", resetAll);

toSetupBtns.forEach((btn) => {
  btn.addEventListener("click", resetAll);
});

rankTabs.forEach((tab) => {
  const key = tab.dataset.key;
  tab.addEventListener("click", () => showRank(key));
});

Object.values(drawBtns).forEach((btn) => {
  if (!btn) return;
  const key = btn.dataset.key;
  btn.addEventListener("click", () => handleDraw(key));
});

Object.values(nextBtns).forEach((btn) => {
  if (!btn) return;
  const key = btn.dataset.key;
  btn.addEventListener("click", () => showNextPrize(key));
});

// ===== 기본값 버튼: 경품별 인원만 세팅 =====
function applyDefaultCounts() {
  prizeList.forEach((p) => {
    if (rankInputs[p.key]) {
      rankInputs[p.key].value = defaultCounts[p.key] ?? 0;
    }
  });
  setSetupStatus(
    "기본값이 적용되었습니다. 참석 인원만 입력 후 설정 완료를 눌러주세요.",
    "info"
  );
}

// ===== 함수들 =====

// 설정 완료
function handleSetup() {
  const total = parseInt(totalInput.value, 10);
  if (!Number.isInteger(total) || total <= 0) {
    setSetupStatus("참석 인원을 올바르게 입력하세요.", "error");
    return;
  }

  const counts = {};
  let sum = 0;

  for (const p of prizeList) {
    const val = parseInt(rankInputs[p.key].value, 10) || 0;
    if (val < 0) {
      setSetupStatus("경품별 인원은 0 이상으로 입력하세요.", "error");
      return;
    }
    counts[p.key] = val;
    sum += val;
  }

  if (sum > total) {
    setSetupStatus("총 당첨 인원이 참석 인원보다 많습니다.", "error");
    return;
  }

  totalParticipants = total;
  winnerCounts = counts;
  remainingNumbers = Array.from({ length: total }, (_, i) => i + 1);

  winners = {};
  for (const p of prizeList) {
    winners[p.key] = [];
  }

  lottoAnimating = false;
  if (restartBtn) restartBtn.style.display = "none";

  // 화면 초기화
  for (const p of prizeList) {
    quotaEls[p.key].textContent = winnerCounts[p.key] || 0;
    winnersDisplay[p.key].innerHTML = "";
    rankStatusEls[p.key].textContent = "";
    if (drawBtns[p.key]) drawBtns[p.key].disabled = false;
  }

  Object.values(lottoWrappers).forEach((wrapper) => {
    wrapper.innerHTML = "";
  });

  showStep("step-prize-spam");
  document.getElementById("step-setup").classList.remove("active");
  rankNav.classList.remove("hidden");
  showRank("spam");

  setSetupStatus(
    "설정이 완료되었습니다. 원하는 경품을 선택해 추첨하세요.",
    "ok"
  );
}

// 경품 추첨
function handleDraw(key) {
  if (!winnerCounts.hasOwnProperty(key)) {
    rankStatusEls[key].textContent =
      "먼저 설정 화면에서 인원을 입력해주세요.";
    return;
  }

  const countForPrize = winnerCounts[key] || 0;
  const already = winners[key].length;

  if (already >= countForPrize && countForPrize > 0) {
    rankStatusEls[key].textContent = `${getLabel(
      key
    )} 경품은 이미 추첨이 완료되었습니다.`;
    updateWinnerDisplay(key, winners[key], []);
    if (drawBtns[key]) drawBtns[key].disabled = true;
    return;
  }

  if (countForPrize === 0) {
    rankStatusEls[key].textContent =
      `${getLabel(key)} 경품은 당첨 인원이 0명으로 설정되어 있습니다.`;
    if (drawBtns[key]) drawBtns[key].disabled = true;
    return;
  }

  // 로또볼 연출 대상이면 애니메이션 추첨
  if (lottoPrizeKeys.includes(key)) {
    drawPrizeWithAnimation(key);
    return;
  }

  // 일반 추첨
  const toDraw = countForPrize - already;
  if (toDraw > remainingNumbers.length) {
    rankStatusEls[key].textContent =
      `남은 인원보다 ${getLabel(
        key
      )} 경품에서 더 많은 인원을 뽑으려고 합니다. 설정을 확인해주세요.`;
    return;
  }

  const newlyPicked = [];
  for (let i = 0; i < toDraw; i++) {
    const idx = Math.floor(Math.random() * remainingNumbers.length);
    const picked = remainingNumbers.splice(idx, 1)[0];
    newlyPicked.push(picked);
  }

  winners[key] = winners[key].concat(newlyPicked);
  updateWinnerDisplay(key, winners[key], newlyPicked);

  rankStatusEls[key].textContent = `${getLabel(
    key
  )} ${newlyPicked.length}명 추첨 완료!`;
  if (drawBtns[key]) drawBtns[key].disabled = true;

  if (checkAllFinished()) {
    globalProgress.textContent =
      "모든 경품 추첨이 완료되었습니다. 축하드립니다! 🎉";
    if (restartBtn) restartBtn.style.display = "inline-flex";
  } else {
    updateGlobalProgress();
  }
}

// 로또볼 연출 추첨 (에어팟/아이패드)
function drawPrizeWithAnimation(key) {
  const countForPrize = winnerCounts[key] || 0;
  const already = winners[key].length;
  const toDraw = countForPrize - already;

  const statusEl = rankStatusEls[key];
  const lottoWrapper = lottoWrappers[key];

  if (!lottoWrapper) {
    // wrapper 없으면 일반 방식
    handleDrawNormalFallback(key);
    return;
  }

  if (countForPrize === 0) {
    statusEl.textContent = `${getLabel(
      key
    )} 당첨 인원이 0명으로 설정되어 있습니다.`;
    if (drawBtns[key]) drawBtns[key].disabled = true;
    return;
  }

  if (already >= countForPrize) {
    statusEl.textContent = `${getLabel(key)} 경품은 이미 추첨이 완료되었습니다.`;
    if (drawBtns[key]) drawBtns[key].disabled = true;
    updateWinnerDisplay(key, winners[key], []);
    return;
  }

  if (toDraw > remainingNumbers.length) {
    statusEl.textContent =
      "남은 인원보다 더 많은 인원을 뽑으려고 합니다. 설정을 확인해주세요.";
    return;
  }

  if (lottoAnimating) return;
  lottoAnimating = true;

  lottoWrapper.innerHTML = "";
  const lottoBalls = [];
  for (let i = 0; i < toDraw; i++) {
    const ball = document.createElement("div");
    ball.className = "lotto-ball";
    ball.textContent = "?";
    lottoWrapper.appendChild(ball);
    lottoBalls.push(ball);
  }

  if (drawBtns[key]) drawBtns[key].disabled = true;
  statusEl.textContent = "추첨 중입니다...";

  const finalPicked = [];
  let currentPickIndex = 0;

  function animateOneWinner() {
    if (currentPickIndex >= toDraw) {
      winners[key] = winners[key].concat(finalPicked);
      updateWinnerDisplay(key, winners[key], finalPicked);
      statusEl.textContent = `${getLabel(key)} ${finalPicked.length}명 추첨 완료!`;
      lottoAnimating = false;

      if (checkAllFinished()) {
        globalProgress.textContent =
          "모든 경품 추첨이 완료되었습니다. 축하드립니다! 🎉";
        if (restartBtn) restartBtn.style.display = "inline-flex";
      } else {
        updateGlobalProgress();
      }
      return;
    }

    let ticks = 0;
    const maxTicks = 25;
    const ball = lottoBalls[currentPickIndex];

    const interval = setInterval(() => {
      if (remainingNumbers.length === 0) {
        clearInterval(interval);
        lottoAnimating = false;
        return;
      }

      const idx = Math.floor(Math.random() * remainingNumbers.length);
      const val = remainingNumbers[idx];
      ball.textContent = val;

      ticks++;
      if (ticks >= maxTicks) {
        clearInterval(interval);
        const picked = remainingNumbers.splice(idx, 1)[0];
        ball.textContent = picked;
        finalPicked.push(picked);
        currentPickIndex++;
        setTimeout(animateOneWinner, 400);
      }
    }, 80);
  }

  animateOneWinner();
}

// wrapper가 없을 때 일반 추첨
function handleDrawNormalFallback(key) {
  const countForPrize = winnerCounts[key] || 0;
  const already = winners[key].length;
  const toDraw = countForPrize - already;

  if (toDraw <= 0) return;
  const newlyPicked = [];
  for (let i = 0; i < toDraw; i++) {
    const idx = Math.floor(Math.random() * remainingNumbers.length);
    const picked = remainingNumbers.splice(idx, 1)[0];
    newlyPicked.push(picked);
  }
  winners[key] = winners[key].concat(newlyPicked);
  updateWinnerDisplay(key, winners[key], newlyPicked);
  rankStatusEls[key].textContent = `${getLabel(
    key
  )} ${newlyPicked.length}명 추첨 완료!`;
}

// 다음 경품 화면
function showNextPrize(fromKey) {
  const idx = prizeKeys.indexOf(fromKey);
  if (idx === -1) return;
  const nextIdx = (idx + 1) % prizeKeys.length;
  showRank(prizeKeys[nextIdx]);
}

// 특정 탭(경품 or 추첨현황) 화면 보이기
function showRank(key) {
  currentKey = key;

  if (key === "summary") {
    // ✅ 추첨현황 화면
    showStep("step-summary");
    updateSummaryView();
  } else {
    // 기존 경품 화면
    showStep(`step-prize-${key}`);
  }

  rankTabs.forEach((tab) => {
    const tKey = tab.dataset.key;
    tab.classList.toggle("active", tKey === key);
  });

  updateGlobalProgress();
}

// STEP 표시 전환
function showStep(stepId) {
  steps.forEach((s) => {
    if (s.id === stepId) s.classList.add("active");
    else s.classList.remove("active");
  });
}

// 상단 진행 상태
function updateGlobalProgress() {
  if (!currentKey) {
    globalProgress.textContent =
      "참석 인원과 경품별 인원을 설정한 뒤, 원하는 경품을 선택해 추첨하세요.";
    return;
  }

  if (checkAllFinished()) {
    globalProgress.textContent =
      "모든 경품 추첨이 완료되었습니다. 축하드립니다! 🎉";
    return;
  }

  if (currentKey === "summary") {
    globalProgress.textContent =
      "현재 추첨 현황 화면입니다. 진행된 경품들의 당첨 결과를 한눈에 볼 수 있습니다.";
    return;
  }

  globalProgress.textContent = `현재 ${getLabel(
    currentKey
  )} 경품 화면입니다. (이미 추첨된 경품은 다시 눌러도 결과만 표시됩니다.)`;
}

// 모든 경품 추첨 완료 여부
function checkAllFinished() {
  return prizeKeys.every(
    (key) => (winners[key]?.length || 0) >= (winnerCounts[key] || 0)
  );
}

// 당첨 번호 표시 + 그리드 열수 동적 조정
function updateWinnerDisplay(key, allWinners, newlyPicked) {
  const container = winnersDisplay[key];
  container.innerHTML = "";

  const sorted = [...allWinners].sort((a, b) => a - b);
  const count = sorted.length;

  if (count === 0) {
    container.style.gridTemplateColumns = "repeat(1, minmax(0, 1fr))";
    return;
  }

  let cols;
  if (count >= 200) cols = 20;
  else if (count >= 160) cols = 18;
  else if (count >= 120) cols = 16;
  else if (count >= 80) cols = 14;
  else if (count >= 40) cols = 12;
  else if (count >= 20) cols = 10;
  else if (count >= 10) cols = 8;
  else cols = Math.min(count, 6);

  container.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
  container.style.justifyContent = "center";

  sorted.forEach((num) => {
    const div = document.createElement("div");
    div.classList.add("winner-chip");
    div.textContent = String(num);
    if (newlyPicked.includes(num)) div.classList.add("highlight");
    container.appendChild(div);
  });

  setTimeout(() => {
    container
      .querySelectorAll(".winner-chip.highlight")
      .forEach((chip) => chip.classList.remove("highlight"));
  }, 1500);
}

// ✅ 추첨현황 화면 업데이트
function updateSummaryView() {
  if (!summaryContainer) return;
  summaryContainer.innerHTML = "";

  summaryPrizeKeys.forEach((key) => {
    const group = document.createElement("div");
    group.className = "summary-group";

    const title = document.createElement("div");
    title.className = "summary-title";
    title.textContent = getLabel(key);
    group.appendChild(title);

    const winnersForPrize = winners[key] || [];
    const countForPrize = winnerCounts[key] || 0;

    if (!winnersForPrize.length) {
      const empty = document.createElement("div");
      empty.className = "summary-empty";
      empty.textContent =
        countForPrize > 0
          ? "아직 추첨되지 않았습니다."
          : "당첨 인원이 0명으로 설정되었습니다.";
      group.appendChild(empty);
    } else {
      const wrapper = document.createElement("div");
      wrapper.className = "summary-winners";

      const sorted = [...winnersForPrize].sort((a, b) => a - b);
      sorted.forEach((num) => {
        const chip = document.createElement("div");
        chip.className = "winner-chip summary-chip";
        chip.textContent = String(num);
        wrapper.appendChild(chip);
      });

      group.appendChild(wrapper);
    }

    summaryContainer.appendChild(group);
  });
}

// 설정 상태 메시지
function setSetupStatus(message, type = "") {
  setupStatus.textContent = message;
  setupStatus.classList.remove("ok", "error", "info");
  if (type) setupStatus.classList.add(type);
}

// 라벨 가져오기
function getLabel(key) {
  const found = prizeList.find((p) => p.key === key);
  return found ? found.label : key;
}

// 전체 초기화 (0으로)
function resetAll() {
  totalParticipants = 0;
  remainingNumbers = [];
  winnerCounts = {};
  winners = {};
  prizeKeys.forEach((k) => (winners[k] = []));
  currentKey = null;
  lottoAnimating = false;

  totalInput.value = "";
  for (const p of prizeList) {
    rankInputs[p.key].value = "";
    quotaEls[p.key].textContent = "0";
    winnersDisplay[p.key].innerHTML = "";
    rankStatusEls[p.key].textContent = "";
    if (drawBtns[p.key]) drawBtns[p.key].disabled = false;
  }

  Object.values(lottoWrappers).forEach((wrapper) => {
    wrapper.innerHTML = "";
  });

  if (restartBtn) restartBtn.style.display = "none";

  showStep("step-setup");
  rankNav.classList.add("hidden");
  rankTabs.forEach((tab) => tab.classList.remove("active"));

  updateGlobalProgress();
  setSetupStatus(
    "초기화되었습니다. 필요하면 기본값을 불러와 다시 설정하세요.",
    "info"
  );
}

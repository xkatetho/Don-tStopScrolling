let video;
let predictions = [];
let handpose;
let fingerimg; 
let tablet;

let classifier;
let label = 'Turn your mic on';
let soundModel = 'https://teachablemachine.withgoogle.com/models/rll8_CKVu/'; //Teachble Machine model URL para detetar o som do "scroll"

let page1, page2, page3, page4;

let fillPercent = 0;
let lastScrollTime = 0;
let lastDecrementTime = 0;

//É para fazer a animação do scroll, para dar mais personalidade à experiência
let scrollY = 0;
let targetScrollY = 0;
let pageIndex = 0;

let popups = [];

let fingerX = -1; 
let fingerY = -1;

//Estou a adicionar estas variáveis porque quando o jogo começa há um bocado de lag nas funcionalidades da câmara/microfone, assim o utilizador não perde logo.
let gameStartTime = 0;
let gameStarted = false;

//adicionar som para meter a experiência mais estimulante
let sound1, sound2, sound3, sound4;
let popupSound;

function preload() {
  sound1 = loadSound('assets/sounds/sound1.mp3');
  sound2 = loadSound('assets/sounds/sound2.mp3');
  sound3 = loadSound('assets/sounds/sound3.mp3');
  sound4 = loadSound('assets/sounds/sound4.mp3');
  popupSound = loadSound('assets/sounds/popup.mp3');

  tablet = loadImage('assets/images/tablet.jpg');
  fingerimg = loadImage('assets/images/cursor.png');
  page1 = loadImage('assets/images/image1.jpg');
  page2 = loadImage('assets/images/image2.jpg');
  page3 = loadImage('assets/images/image3.jpg');
  page4 = loadImage('assets/images/image4.jpg');
  classifier = ml5.soundClassifier(soundModel + 'model.json');
}

function setup() {
  createCanvas(displayWidth, displayHeight);
  
  video = createCapture(VIDEO);
  video.size(displayWidth, displayHeight);
  handpose = ml5.handpose(video, modelReady);
  handpose.on("predict", results => {
    predictions = results;
  });
  video.hide();
  classifier.classify(gotResult);
}

function modelReady() {
  console.log("Handpose ready!");
}

function draw() {
  image(tablet, 0, 0, displayWidth, displayHeight);
  image(video, displayWidth-530, 50, 450, 300);
  drawFeed();
  updateAndDrawPopups();
  drawIndexTip();
  updateBar();
  drawBar();
  updatePageMusic(); 
}

function drawIndexTip() {
  for (let i = 0; i < predictions.length; i++) {
    const prediction = predictions[i];
    const indexFinger = prediction.annotations?.indexFinger;
    if (!indexFinger) continue;
    
    const tip = indexFinger[3];
    fingerX = map(tip[0], 0, 450, 0, displayWidth);
    fingerY = map(tip[1], 0, 300, 0, displayHeight);
    image(fingerimg, fingerX, fingerY, 120, 120);
  }
}


function drawFeed() {
  let feedWidth = displayWidth / 4;
  let boxX = 900;
  scrollY = lerp(scrollY, targetScrollY, 0.1);
  for (let i = pageIndex; i <= pageIndex + 1; i++) {
    let img = getPageImage(i % 4);
    image(img, boxX, i * displayHeight - scrollY, feedWidth, displayHeight - 100);
  }
}

function getPageImage(p) {
  if (p === 0) return page1;
  if (p === 1) return page2;
  if (p === 2) return page3;
  if (p === 3) return page4;
}

function gotResult(error, results) {
  if (error) { console.error(error); return; }
  label = results[0].label;

  if (label === "scroll") {
    if (!gameStarted) {
      gameStartTime = millis();
      gameStarted = true;
    }
    lastScrollTime = millis();
    spawnPopup();

    //Só pode scrollar se nao tiver popups
    if (popups.length === 0) {
      fillPercent += 5;
      pageIndex++;
      targetScrollY = pageIndex * displayHeight;
    }
  }
}

function updateBar() {
  if (millis() - lastScrollTime > 10000) {
    if (millis() - lastDecrementTime > 1000) {
      fillPercent -= 5;
      lastDecrementTime = millis();
    }
  }
  //Também para corrigir o lag inicial do jogo, para evitar que o utilizador perca logo.
  fillPercent = constrain(fillPercent, 0, 100);
  if (fillPercent <= 0 && gameStarted && millis() - gameStartTime > 70000) {
    window.location.href = 'gameover.html';
  }
}

function drawBar() {
  let barX = 300;
  let barH = displayHeight-400;
  fill(100);
  noStroke();
  rect(barX, 150, 60, barH);
  let filledH = map(fillPercent, 0, 100, 0, barH);
  fill(250, 0, 250);
  rect(barX, 150 + (barH - filledH), 60, filledH);
  fill(255);
  textAlign(CENTER);
  textSize(24);
  text('Your Dopamine Counter', barX + 32, 100);
  textSize(20);
  text(floor(fillPercent) + '%', barX + 32, 130);
}

function isFist() {
  if (predictions.length === 0) return false;
  const hand = predictions[0];
  const palm = hand.landmarks[0];
  const fingertips = [8, 12, 16, 20];
  for (let tip of fingertips) {
    let d = dist(
      hand.landmarks[tip][0], hand.landmarks[tip][1],
      palm[0], palm[1]
    );
    if (d > 80) return false;
  }
  return true;
}

function spawnPopup() {
  if (fillPercent >= 30) {
    let count = 1;
    if (fillPercent >= 50 && fillPercent <= 65) {
      count = 2;
    } else if (fillPercent > 65 && fillPercent <= 80) {
      count = 3;
    } else if (fillPercent > 80) {
      count = 10;
    }
    for (let i = 0; i < count; i++) {
      let cx = random(320, displayWidth - 320);
      let cy = random(200, displayHeight - 200);
      let speed = 0;
      if (fillPercent >= 50 && fillPercent <= 65){ 
        speed = 1;
      } else if (fillPercent > 65 && fillPercent <= 80) {
        speed = 2;
      } else if (fillPercent > 80) {
        speed = 12;
      }
      popups.push({ x: cx, y: cy, w: 350, h: 180, dx: speed });
      if (popupSound.isLoaded()) popupSound.play();
    }
  }
}

function updateAndDrawPopups() {
  for (let i = popups.length - 1; i >= 0; i--) {
    let p = popups[i];

    p.x += p.dx;
    if (p.x <= 0 || p.x + p.w >= displayWidth) {
      p.dx *= -1;
      p.x = constrain(p.x, 0, displayWidth - p.w);
    }
    let btnCX = p.x + p.w - 20;
    let btnCY = p.y + 20;
    let btnR = 25;
    if (isFist() && dist(fingerX, fingerY, p.x + p.w/2, p.y + p.h/2) < 200) {
      popups.splice(i, 1);
      continue;
    }
    stroke(20);
    strokeWeight(3);
    fill(255);
    rect(p.x, p.y, p.w, p.h, 30);
    fill(0);
    noStroke();
    textSize(20);
    textAlign(CENTER, CENTER);
    text("This is a Pop-up!", p.x + p.w / 2, p.y + p.h / 2);
    fill(220, 0, 0);
    noStroke();
    circle(btnCX, btnCY, btnR * 2);
    fill(255);
    textSize(18);
    textAlign(CENTER, CENTER);
    text("X", btnCX, btnCY);
    textAlign(LEFT, BASELINE);
  }
}

function updatePageMusic() {
  let sounds = [sound1, sound2, sound3, sound4];
  for (let i = 0; i < sounds.length; i++) {
    if (!sounds[i].isLoaded()) continue;
    if (i === pageIndex % 4) {
      if (!sounds[i].isPlaying()) sounds[i].loop();
    } else {
      if (sounds[i].isPlaying()) sounds[i].stop();
    }
  }
}

function keyPressed() {
  if (key === 'k' || key === 'K') {
    if (!gameStarted) {
      gameStartTime = millis();
      gameStarted = true;
    }
    lastScrollTime = millis();

    if (popups.length === 0) {
      fillPercent += 5;
      spawnPopup();
      pageIndex++;
      targetScrollY = pageIndex * displayHeight;
    }
  }
}
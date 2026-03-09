// 數綿羊 - 助眠程式

class SheepCounter {
  constructor() {
    this.count = 0;
    this.isRunning = false;
    this.interval = null;
    this.speed = 2000; // ms per sheep
    this.useVoice = false;
    this.voiceLang = 'zh-TW';
    this.synth = window.speechSynthesis;
    this.voices = [];

    // 聲音遞減設定
    this.fadeOutEnabled = false;
    this.fadeOutDuration = 30; // Seconds: 聲音在 start 後多久漸弱到 0
    this.fadeOutStartTime = null;
    this.currentVolume = 1.0; // 目前音量

    // DOM elements
    this.countDisplay = document.getElementById('count');
    this.sheepDisplay = document.getElementById('sheepDisplay');
    this.startBtn = document.getElementById('startBtn');
    this.pauseBtn = document.getElementById('pauseBtn');
    this.resetBtn = document.getElementById('resetBtn');
    this.speedRange = document.getElementById('speedRange');
    this.speedValue = document.getElementById('speedValue');
    this.voiceToggle = document.getElementById('voiceToggle');
    this.voiceSelect = document.getElementById('voiceSelect');
    this.fadeOutToggle = document.getElementById('fadeOutToggle');
    this.fadeOutInput = document.getElementById('fadeOutInput');
    this.fadeOutValue = document.getElementById('fadeOutValue');

    this.init();
  }

  init() {
    // Load voices for TTS
    if (this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = () => this.loadVoices();
    }
    this.loadVoices();

    // Event listeners
    this.startBtn.addEventListener('click', () => this.start());
    this.pauseBtn.addEventListener('click', () => this.pause());
    this.resetBtn.addEventListener('click', () => this.reset());

    this.speedRange.addEventListener('input', (e) => {
      this.speed = parseFloat(e.target.value) * 1000;
      this.speedValue.textContent = e.target.value;
      if (this.isRunning) {
        this.pause();
        this.start();
      }
    });

    this.voiceToggle.addEventListener('change', (e) => {
      this.useVoice = e.target.checked;
      if (this.useVoice && this.synth.speaking) {
        this.synth.cancel();
      }
    });

    this.voiceSelect.addEventListener('change', (e) => {
      this.voiceLang = e.target.value;
    });

    // 聲音遞減設定
    this.fadeOutToggle.addEventListener('change', (e) => {
      this.fadeOutEnabled = e.target.checked;
      if (this.fadeOutEnabled && this.isRunning && !this.fadeOutStartTime) {
        this.fadeOutStartTime = Date.now();
        console.log('聲音漸弱功能已啟用，開始計時');
      }
    });

    // 快速選擇按鈕
    const fadeButtons = document.querySelectorAll('.fade-btn');
    fadeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const seconds = parseInt(btn.dataset.seconds, 10);
        this.fadeOutDuration = seconds;
        this.fadeOutInput.value = seconds;
        console.log(`聲音漸弱時間設為 ${seconds} 秒`);
      });
    });

    this.fadeOutInput.addEventListener('input', (e) => {
      this.fadeOutDuration = parseFloat(e.target.value);
      console.log(`自訂聲音漸弱時間設為 ${this.fadeOutDuration} 秒`);
    });
  }

  loadVoices() {
    this.voices = this.synth.getVoices();
    console.log('語音列表已載入，共', this.voices.length, '個語音');

    // 列出所有中文語音，方便 debug
    const chineseVoices = this.voices.filter(v => v.lang.startsWith('zh'));
    console.log('中文語音列表:', chineseVoices.map(v => `${v.name} (${v.lang})`));

    // 如果還沒有語音，稍後重試
    if (this.voices.length === 0) {
      console.warn('沒有找到任何語音，可能是瀏覽器尚未準備好');
    }

    // 嘗試設定音量（有些瀏覽器不支援 per-utterance volume，用 global 代替）
    if (this.synth) {
      console.log('Synth volume:', this.synth.volume);
    }
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.startBtn.disabled = true;
    this.pauseBtn.disabled = false;

    // 設定 fadeOut 起始時間（如果還沒設定過）
    if (!this.fadeOutStartTime) {
      this.fadeOutStartTime = Date.now();
    }

    this.runCycle();
  }

  pause() {
    this.isRunning = false;
    this.startBtn.disabled = false;
    this.pauseBtn.disabled = true;
    clearTimeout(this.interval);
    if (this.synth.speaking) {
      this.synth.cancel();
    }
  }

  reset() {
    this.pause();
    this.count = 0;
    this.updateCount();
    this.sheepDisplay.innerHTML = '';
    this.fadeOutStartTime = null;
    this.currentVolume = 1.0;
    if (this.synth) {
      this.synth.volume = 1.0; // 重置回原始音量
    }
  }

  runCycle() {
    if (!this.isRunning) return;

    // 計算當前音量（如果啟用了漸弱）
    let volume = 1.0;
    if (this.fadeOutEnabled && this.fadeOutStartTime) {
      const elapsedMs = Date.now() - this.fadeOutStartTime;
      const fadeMs = this.fadeOutDuration * 1000;
      const ratio = elapsedMs / fadeMs;
      volume = Math.max(0, 1 - ratio);
      this.currentVolume = volume;
      console.log(`[fadeOut] 經過 ${(elapsedMs/1000).toFixed(1)} 秒，音量=${volume.toFixed(2)}`);
    }

    this.count++;
    this.updateCount();
    this.showSheep();

    // 只有音量大於 0 且語音功能啟用時才語音播報
    if (volume > 0 && this.useVoice) {
      this.speak(volume);
    } else if (volume === 0) {
      console.log('[fadeOut] 音量已降至 0，停止語音播報');
      if (this.synth.speaking) {
        this.synth.cancel();
      }
    }

    this.interval = setTimeout(() => this.runCycle(), this.speed);
  }

  updateCount() {
    this.countDisplay.textContent = this.count;
  }

  showSheep() {
    const sheep = document.createElement('div');
    sheep.className = 'sheep';
    sheep.textContent = '🐑';

    // 清空之前的綿羊（讓畫面保持乾淨）
    this.sheepDisplay.innerHTML = '';
    this.sheepDisplay.appendChild(sheep);
  }

  speak(volume = 1.0) {
    console.log('=== speak() 被呼叫 ===');
    console.log('useVoice:', this.useVoice);
    console.log('目標音量:', volume);
    console.log('synth:', this.synth);
    console.log('synth.speaking:', this.synth ? this.synth.speaking : 'N/A');

    if (!this.useVoice || !this.synth) {
      console.warn('語音功能未啟用或 synth 不存在');
      return;
    }

    const text = this.getNumberText(this.count);
    console.log('要說出的文字:', text);

    const utter = new SpeechSynthesisUtterance(text);
    console.log('SpeechSynthesisUtterance 建立完成');

    // 嘗試設定語言
    const voice = this.voices.find(v => v.lang.startsWith(this.voiceLang));
    if (voice) {
      utter.voice = voice;
      console.log('使用語音:', voice.name, voice.lang);
    } else {
      console.warn('找不到語系為', this.voiceLang, '的語音，將使用預設');
    }

    utter.rate = 0.8;
    utter.pitch = 0.9;
    utter.volume = volume; // 設定音量 (0.0 - 1.0)
    console.log('utter.volume 設定為:', volume);

    console.log('開始说话 utter.speak()');
    this.synth.speak(utter);

    // 監聽事件
    utter.onstart = () => console.log('語音開始播放');
    utter.onend = () => console.log('語音播放結束');
    utter.onerror = (e) => console.error('語音播放錯誤:', e);
  }

  getNumberText(num) {
    // 數字轉換為中文數字（支援到 99）
    const getChineseNumber = (n) => {
      const digits = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
      if (n < 10) return digits[n];
      if (n < 20) return n === 10 ? '十' : '十' + digits[n - 10];
      if (n < 100) {
        const tens = Math.floor(n / 10);
        const ones = n % 10;
        return digits[tens] + '十' + (ones === 0 ? '' : digits[ones]);
      }
      return n.toString(); // 超過100就返回數字
    };

    const numberText = getChineseNumber(num);
    const suffixes = {
      'zh-TW': '隻羊',
      'zh-CN': '只羊',
      'en': ' sheep',
      'ja': '匹の羊'
    };
    return numberText + (suffixes[this.voiceLang] || ' sheep');
  }
}

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  new SheepCounter();
});

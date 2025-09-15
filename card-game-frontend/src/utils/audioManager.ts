/**
 * 音频管理器 - 负责游戏中所有音效和背景音乐的管理
 */

class AudioManager {
  private static instance: AudioManager;
  private sounds: Map<string, HTMLAudioElement> = new Map();
  private backgroundMusic: HTMLAudioElement | null = null;
  private isMuted: boolean = false;
  private soundVolume: number = 0.8;
  private musicVolume: number = 0.5;

  private constructor() {
    // 预加载常用音效
    this.preloadCommonSounds();
  }

  static getInstance(): AudioManager {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }
    return AudioManager.instance;
  }

  /**
   * 预加载常用音效
   */
  private preloadCommonSounds() {
    const commonSounds = [
      'plus', 'minus', 'multiply', 'divide', 'equals',
      'jiafen', 'flip', 'skip', 'bracket'
    ];

    commonSounds.forEach(sound => {
      this.loadSound(sound, `/sound/${sound}.wav`);
    });
  }

  /**
   * 加载音效文件
   */
  private loadSound(name: string, path: string): HTMLAudioElement {
    if (this.sounds.has(name)) {
      return this.sounds.get(name)!;
    }

    const audio = new Audio(path);
    audio.preload = 'auto';
    audio.volume = this.soundVolume;
    this.sounds.set(name, audio);
    return audio;
  }

  /**
   * 播放数字音效（用于卡牌点击）
   */
  playNumberSound(number: number) {
    if (this.isMuted) return;

    const soundName = `number_${number}`;
    let audio = this.sounds.get(soundName);
    
    if (!audio) {
      audio = this.loadSound(soundName, `/sound/${number}.wav`);
    }

    // 克隆音频以支持快速连续播放
    const clonedAudio = audio.cloneNode() as HTMLAudioElement;
    clonedAudio.volume = this.soundVolume;
    clonedAudio.play().catch(err => {
      console.warn('播放数字音效失败:', err);
    });
  }

  /**
   * 播放操作按钮音效
   */
  playOperatorSound(operator: '+' | '-' | '×' | '÷' | '=') {
    if (this.isMuted) return;

    const soundMap: Record<string, string> = {
      '+': 'plus',
      '-': 'minus',
      '×': 'multiply',
      '÷': 'divide',
      '=': 'equals'
    };

    const soundName = soundMap[operator];
    if (!soundName) return;

    const audio = this.sounds.get(soundName);
    if (audio) {
      const clonedAudio = audio.cloneNode() as HTMLAudioElement;
      clonedAudio.volume = this.soundVolume;
      clonedAudio.play().catch(err => {
        console.warn('播放操作音效失败:', err);
      });
    }
  }

  /**
   * 播放加分音效
   */
  playScoreSound() {
    if (this.isMuted) return;

    const audio = this.sounds.get('jiafen');
    if (audio) {
      const clonedAudio = audio.cloneNode() as HTMLAudioElement;
      clonedAudio.volume = this.soundVolume;
      clonedAudio.play().catch(err => {
        console.warn('播放加分音效失败:', err);
      });
    }
  }

  /**
   * 播放括号音效
   */
  playBracketSound() {
    if (this.isMuted) return;

    const audio = this.sounds.get('bracket');
    if (audio) {
      const clonedAudio = audio.cloneNode() as HTMLAudioElement;
      clonedAudio.volume = this.soundVolume;
      clonedAudio.play().catch(err => {
        console.warn('播放括号音效失败:', err);
      });
    }
  }

  /**
   * 播放发牌音效
   */
  playDealSound() {
    if (this.isMuted) return;

    const audio = this.sounds.get('flip');
    if (audio) {
      const clonedAudio = audio.cloneNode() as HTMLAudioElement;
      clonedAudio.volume = this.soundVolume;
      clonedAudio.play().catch(err => {
        console.warn('播放发牌音效失败:', err);
      });
    }
  }

  /**
   * 播放跳过音效
   */
  playSkipSound() {
    if (this.isMuted) return;

    const audio = this.sounds.get('skip');
    if (audio) {
      const clonedAudio = audio.cloneNode() as HTMLAudioElement;
      clonedAudio.volume = this.soundVolume;
      clonedAudio.play().catch(err => {
        console.warn('播放跳过音效失败:', err);
      });
    }
  }

  /**
   * 开始播放背景音乐
   */
  startBackgroundMusic() {
    if (this.backgroundMusic) {
      this.stopBackgroundMusic();
    }

    this.backgroundMusic = new Audio('/sound/playtime-background.mp3');
    this.backgroundMusic.loop = true;
    this.backgroundMusic.volume = this.musicVolume;
    
    if (!this.isMuted) {
      this.backgroundMusic.play().catch(err => {
        console.warn('背景音乐播放失败:', err);
        // 可能需要用户交互才能播放，将在用户第一次点击时重试
      });
    }
  }

  /**
   * 停止背景音乐
   */
  stopBackgroundMusic() {
    if (this.backgroundMusic) {
      this.backgroundMusic.pause();
      this.backgroundMusic.currentTime = 0;
      this.backgroundMusic = null;
    }
  }

  /**
   * 暂停背景音乐
   */
  pauseBackgroundMusic() {
    if (this.backgroundMusic && !this.backgroundMusic.paused) {
      this.backgroundMusic.pause();
    }
  }

  /**
   * 恢复背景音乐
   */
  resumeBackgroundMusic() {
    if (this.backgroundMusic && this.backgroundMusic.paused && !this.isMuted) {
      this.backgroundMusic.play().catch(err => {
        console.warn('恢复背景音乐失败:', err);
      });
    }
  }

  /**
   * 设置静音状态
   */
  setMuted(muted: boolean) {
    this.isMuted = muted;
    
    if (muted) {
      this.pauseBackgroundMusic();
    } else {
      this.resumeBackgroundMusic();
    }
  }

  /**
   * 获取静音状态
   */
  getMuted(): boolean {
    return this.isMuted;
  }

  /**
   * 设置音效音量
   */
  setSoundVolume(volume: number) {
    this.soundVolume = Math.max(0, Math.min(1, volume));
    this.sounds.forEach(audio => {
      audio.volume = this.soundVolume;
    });
  }

  /**
   * 设置背景音乐音量
   */
  setMusicVolume(volume: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.backgroundMusic) {
      this.backgroundMusic.volume = this.musicVolume;
    }
  }

  /**
   * 清理资源（页面卸载时调用）
   */
  cleanup() {
    this.stopBackgroundMusic();
    this.sounds.clear();
  }
}

export default AudioManager.getInstance();
/*
 * 烟花场景：Three.js 火箭升空、粒子爆炸、辉光后处理
 * 依赖：vendor/three.min.js（window.THREE）
 */
(function () {
  "use strict";

  var T = window.THREE;

  /* 生成粒子贴图：32x32 径向渐变光点 */
  function createParticleTexture() {
    var canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;
    var ctx = canvas.getContext("2d");
    if (!ctx) return new T.CanvasTexture(canvas);
    var gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.3, "rgba(255,255,255,0.9)");
    gradient.addColorStop(0.5, "rgba(255,255,255,0.5)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 32, 32);
    return new T.CanvasTexture(canvas);
  }

  /* 单枚烟花：rocket 阶段上升，explode 阶段绽放并衰减 */
  function Rocket(x, targetY, scene, texture, settings, audio) {
    this.scene = scene;
    this.texture = texture;
    this.settings = settings;
    this.audio = audio;

    this.isDead = false;
    this.phase = "rocket";
    this.timer = 0;
    this.sparkSystem = null;
    this.currentParticleCount = 0;
    this.baseColors = new Float32Array(0);
    this.velocities = new Float32Array(0);
    this.lifetimes = new Float32Array(0);

    /* 随机 1~3 种色相，构成一朵烟花的配色 */
    var hue = Math.random();
    var pick = Math.random();
    this.colors = [];
    if (pick < 0.33) {
      this.colors.push(new T.Color().setHSL(hue, 1, 0.6));
    } else if (pick < 0.66) {
      this.colors.push(new T.Color().setHSL(hue, 1, 0.6));
      this.colors.push(new T.Color().setHSL((hue + 0.5) % 1, 1, 0.5));
    } else {
      this.colors.push(new T.Color().setHSL(hue, 1, 0.6));
      this.colors.push(new T.Color().setHSL((hue + 0.33) % 1, 1, 0.6));
      this.colors.push(new T.Color().setHSL((hue + 0.66) % 1, 1, 0.6));
    }

    this.pos = new T.Vector3(x, -80, (Math.random() - 0.5) * 50);
    this.vel = new T.Vector3(
      (Math.random() - 0.5) * 0.5,
      settings.rocketSpeed * (0.9 + 0.3 * Math.random()),
      (Math.random() - 0.5) * 0.5
    );
    this.targetY = typeof targetY === "number" ? targetY : -10 + 30 * Math.random();

    var geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(this.pos.toArray(), 3));
    this.rocketMesh = new T.Points(
      geometry,
      new T.PointsMaterial({
        size: settings.rocketSize,
        color: this.colors[0],
        map: texture,
        transparent: true,
        depthWrite: false,
        blending: 2
      })
    );
    scene.add(this.rocketMesh);
  }

  Rocket.prototype.update = function (delta) {
    var settings = this.settings;
    var scene = this.scene;

    /* 面板实时调节粒子大小 */
    if (this.sparkSystem) this.sparkSystem.material.size = settings.particleSize;
    if (this.rocketMesh) this.rocketMesh.material.size = settings.rocketSize;

    if (this.phase === "rocket") {
      this.pos.add(this.vel);
      this.vel.y *= 0.99;
      if (this.rocketMesh) {
        this.rocketMesh.geometry.attributes.position.setXYZ(0, this.pos.x, this.pos.y, this.pos.z);
        this.rocketMesh.geometry.attributes.position.needsUpdate = true;
      }
      if (this.vel.y < 0.2 || this.pos.y >= this.targetY) this.explode();
      return;
    }

    /* 爆炸阶段 */
    this.timer += delta;
    if (!this.sparkSystem) return;

    var positions = this.sparkSystem.geometry.attributes.position.array;
    var colors = this.sparkSystem.geometry.attributes.color.array;
    var aliveCount = 0;
    var hovering = this.timer < settings.hoverDuration;

    /* 悬停结束后 0.5 秒内重力平滑接管（smoothstep） */
    var t = this.timer;
    var hoverEnd = settings.hoverDuration;
    var gravityEnd = settings.hoverDuration + 0.5;
    var gravityFactor;
    if (t <= hoverEnd) gravityFactor = 0;
    else if (t >= gravityEnd) gravityFactor = 1;
    else {
      t = (t - hoverEnd) / (gravityEnd - hoverEnd);
      gravityFactor = t * t * (3 - 2 * t);
    }

    for (var i = 0; i < this.currentParticleCount; i++) {
      if (this.lifetimes[i] <= 0) continue;
      aliveCount++;
      var idx = 3 * i;
      positions[idx] += this.velocities[idx];
      positions[idx + 1] += this.velocities[idx + 1];
      positions[idx + 2] += this.velocities[idx + 2];
      if (hovering) {
        this.velocities[idx] *= settings.friction;
        this.velocities[idx + 1] *= settings.friction;
        this.velocities[idx + 2] *= settings.friction;
      } else {
        this.velocities[idx + 1] -= settings.gravity * gravityFactor;
        this.velocities[idx] *= 0.98;
        this.velocities[idx + 1] *= 0.98;
        this.velocities[idx + 2] *= 0.98;
        this.lifetimes[i] -= settings.fadeSpeed;
      }
      var life = Math.max(0, this.lifetimes[i]);
      colors[idx] = this.baseColors[idx] * life * 1.5;
      colors[idx + 1] = this.baseColors[idx + 1] * life * 1.5;
      colors[idx + 2] = this.baseColors[idx + 2] * life * 1.5;
    }
    this.sparkSystem.geometry.attributes.position.needsUpdate = true;
    this.sparkSystem.geometry.attributes.color.needsUpdate = true;
    if (aliveCount === 0) this.cleanup();
  };

  Rocket.prototype.explode = function () {
    var settings = this.settings;
    if (settings.soundEnabled) this.audio.playDeepExplosion();

    if (this.rocketMesh) this.scene.remove(this.rocketMesh);
    this.phase = "explode";
    this.timer = 0;
    this.currentParticleCount = settings.particleCount;

    var geometry = new T.BufferGeometry();
    var positions = new Float32Array(3 * this.currentParticleCount);
    var colors = new Float32Array(3 * this.currentParticleCount);
    this.baseColors = new Float32Array(3 * this.currentParticleCount);
    this.velocities = new Float32Array(3 * this.currentParticleCount);
    this.lifetimes = new Float32Array(this.currentParticleCount);

    var force = settings.explosionForce * (0.8 + 0.4 * Math.random());
    for (var i = 0; i < this.currentParticleCount; i++) {
      var idx = 3 * i;
      positions[idx] = this.pos.x;
      positions[idx + 1] = this.pos.y;
      positions[idx + 2] = this.pos.z;

      /* 球面均匀分布随机方向 */
      var theta = Math.random() * Math.PI * 2;
      var phi = Math.acos(2 * Math.random() - 1);
      var speed = force * (0.8 + 0.4 * Math.random());
      this.velocities[idx] = speed * Math.sin(phi) * Math.cos(theta);
      this.velocities[idx + 1] = speed * Math.sin(phi) * Math.sin(theta);
      this.velocities[idx + 2] = speed * Math.cos(phi);

      var color = this.colors[Math.floor(Math.random() * this.colors.length)];
      var brightness = 0.5 + 0.8 * Math.random();
      this.baseColors[idx] = color.r * brightness;
      this.baseColors[idx + 1] = color.g * brightness;
      this.baseColors[idx + 2] = color.b * brightness;
      colors[idx] = this.baseColors[idx];
      colors[idx + 1] = this.baseColors[idx + 1];
      colors[idx + 2] = this.baseColors[idx + 2];
      this.lifetimes[i] = 1;
    }

    geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
    this.sparkSystem = new T.Points(
      geometry,
      new T.PointsMaterial({
        size: settings.particleSize,
        map: this.texture,
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        blending: 2
      })
    );
    this.scene.add(this.sparkSystem);
  };

  Rocket.prototype.cleanup = function () {
    this.isDead = true;
    if (this.sparkSystem) {
      this.scene.remove(this.sparkSystem);
      this.sparkSystem.geometry.dispose();
      this.sparkSystem.material.dispose();
    }
    if (this.rocketMesh) {
      this.scene.remove(this.rocketMesh);
      this.rocketMesh.geometry.dispose();
      this.rocketMesh.material.dispose();
    }
  };

  /* 烟花场景主体 */
  function Fireworks(container, settings, audio) {
    this.container = container;
    this.settings = settings;
    this.audio = audio;
    this.rockets = [];
    this.lastLaunch = 0;
    this.nextLaunchDelay = 0;
    this.burstTimers = [];
    this.rafId = null;

    this.texture = createParticleTexture();

    var scene = new T.Scene();
    scene.fog = new T.FogExp2(0, 0.002);
    var camera = new T.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 4000);
    camera.position.set(0, 0, 150);
    var renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.autoClearColor = false;
    container.appendChild(renderer.domElement);

    var renderPass = new T.RenderPass(scene, camera);
    var bloomPass = new T.UnrealBloomPass(
      new T.Vector2(window.innerWidth, window.innerHeight),
      settings.bloomStrength,
      settings.bloomRadius,
      0
    );
    var composer = new T.EffectComposer(renderer);
    composer.addPass(renderPass);
    composer.addPass(bloomPass);

    /* 星空背景 */
    var starGeometry = new T.BufferGeometry();
    var starPositions = new Float32Array(9000);
    for (var i = 0; i < 9000; i++) {
      starPositions[i] = (Math.random() - 0.5) * 1200;
    }
    starGeometry.setAttribute("position", new T.BufferAttribute(starPositions, 3));
    var starMaterial = new T.PointsMaterial({
      size: 1.5,
      color: 0x888888,
      map: this.texture,
      transparent: true,
      depthWrite: false,
      blending: 2
    });
    scene.add(new T.Points(starGeometry, starMaterial));

    /* 拖尾平面：半透明黑幕叠出粒子残影 */
    var trailMaterial = new T.MeshBasicMaterial({
      color: 0,
      transparent: true,
      opacity: settings.trailOpacity
    });
    var trailMesh = new T.Mesh(new T.PlaneGeometry(4000, 4000), trailMaterial);
    trailMesh.position.z = camera.position.z - 50;
    trailMesh.lookAt(camera.position);
    scene.add(trailMesh);

    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.bloomPass = bloomPass;
    this.composer = composer;
    this.clock = new T.Clock();

    var self = this;

    /* 点击页面任意位置：朝点击位置发射一枚烟花 */
    this.onWindowClick = function (ev) {
      var x = (ev.clientX / window.innerWidth - 0.5) * 300;
      var y = 1 - ev.clientY / window.innerHeight;
      self.rockets.push(new Rocket(x, -30 + 120 * y, scene, self.texture, settings, audio));
      if (settings.soundEnabled) audio.playDeepExplosion();
    };
    window.addEventListener("click", this.onWindowClick);

    this.onResize = function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      bloomPass.resolution.set(window.innerWidth, window.innerHeight);
      composer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", this.onResize);

    this.animate();
  }

  /* 随机位置发射一枚 */
  Fireworks.prototype.launchRandom = function () {
    var x = (Math.random() - 0.5) * 150;
    this.rockets.push(new Rocket(x, undefined, this.scene, this.texture, this.settings, this.audio));
  };

  /* 齐射礼花：取消上一轮未发射的定时器，然后 24 枚按 80ms 间隔连发 */
  Fireworks.prototype.triggerBurst = function () {
    var self = this;
    this.burstTimers.forEach(function (timer) {
      clearTimeout(timer);
    });
    this.burstTimers = [];
    for (var i = 0; i < 24; i++) {
      this.burstTimers.push(
        window.setTimeout(function () {
          self.launchRandom();
        }, 80 * i)
      );
    }
  };

  Fireworks.prototype.animate = function () {
    var self = this;
    var settings = this.settings;

    function frame() {
      self.rafId = requestAnimationFrame(frame);
      var delta = self.clock.getDelta();
      var now = performance.now();

      /* 自动发射 */
      if (settings.autoLaunch && now - self.lastLaunch > self.nextLaunchDelay) {
        self.lastLaunch = now;
        self.nextLaunchDelay = settings.launchInterval + 1000 * Math.random();
        self.launchRandom();
      }

      for (var i = self.rockets.length - 1; i >= 0; i--) {
        var rocket = self.rockets[i];
        rocket.update(delta);
        if (rocket.isDead) self.rockets.splice(i, 1);
      }
      self.composer.render();
    }
    frame();
  };

  Fireworks.prototype.dispose = function () {
    window.removeEventListener("click", this.onWindowClick);
    window.removeEventListener("resize", this.onResize);
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.burstTimers.forEach(function (timer) {
      clearTimeout(timer);
    });
    this.composer.dispose && this.composer.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement && this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  };

  window.XC_FIREWORKS = {
    Fireworks: Fireworks
  };
})();

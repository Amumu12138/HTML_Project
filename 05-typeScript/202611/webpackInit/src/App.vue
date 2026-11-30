<template>
  <div class="app">
    <h1 class="title">🚀 Webpack + TypeScript + Vue3</h1>
    <p class="subtitle">这是一个初始项目模板</p>

    <div class="counter">
      <button class="btn" @click="count--">➖</button>
      <span class="num">{{ count }}</span>
      <button class="btn" @click="count++">➕</button>
    </div>

    <p class="info">点击按钮试试 Vue3 响应式 ✨</p>
    <p class="version">Vue: {{ vueVersion }} | TS: {{ tsVersion }}</p>
  </div>
</template>

<script setup lang="ts">
import { ref, version } from 'vue';

// 使用 ref 定义响应式数据
const count = ref<number>(0);
const vueVersion = version;
const tsVersion = '5.9.3';
</script>

<style scoped>
.app {
  background: rgba(255, 255, 255, 0.95);
  padding: 40px 60px;
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  text-align: center;
  backdrop-filter: blur(10px);
}

.title {
  font-size: 28px;
  color: #333;
  margin-bottom: 8px;
}

.subtitle {
  color: #666;
  margin-bottom: 24px;
}

.counter {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 20px;
  margin: 20px 0;
}

.btn {
  width: 50px;
  height: 50px;
  border: none;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 24px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
}

.btn:hover {
  transform: scale(1.1);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6);
}

.btn:active {
  transform: scale(0.95);
}

.num {
  font-size: 36px;
  font-weight: bold;
  color: #764ba2;
  min-width: 60px;
}

.info {
  color: #888;
  font-size: 14px;
  margin-top: 16px;
}

.version {
  margin-top: 12px;
  font-size: 12px;
  color: #aaa;
}
</style>

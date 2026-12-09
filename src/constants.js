export const STORAGE_KEY = "windowsill-v1";
export const WEATHER_KEY = "windowsill-weather-v1";
export const NOTE_LIMIT = 60;
export const HOURS_AHEAD = 12;
export const DAYS_AHEAD = 5;
export const SVG_NS = "http://www.w3.org/2000/svg";
export const MOON = { x: 833, y: 102, r: 17 };
export const GROW = [0.18, 0.225, 0.283, 0.356, 0.447, 0.562, 0.707, 1];

export const SHANGHAI = {
  name: "上海",
  admin1: "上海市",
  country: "中国",
  latitude: 31.22222,
  longitude: 121.45806,
  timezone: "Asia/Shanghai",
};

export const QUICK_CITIES = [
  { name: "上海", admin1: "上海市", country: "中国", latitude: 31.22222, longitude: 121.45806, timezone: "Asia/Shanghai" },
  { name: "北京", admin1: "北京市", country: "中国", latitude: 39.9075, longitude: 116.39723, timezone: "Asia/Shanghai" },
  { name: "广州", admin1: "广东省", country: "中国", latitude: 23.11667, longitude: 113.25, timezone: "Asia/Shanghai" },
  { name: "深圳", admin1: "广东省", country: "中国", latitude: 22.54554, longitude: 114.0683, timezone: "Asia/Shanghai" },
  { name: "成都", admin1: "四川省", country: "中国", latitude: 30.66667, longitude: 104.06667, timezone: "Asia/Shanghai" },
  { name: "杭州", admin1: "浙江省", country: "中国", latitude: 30.29365, longitude: 120.16142, timezone: "Asia/Shanghai" },
  { name: "西安", admin1: "陕西省", country: "中国", latitude: 34.25833, longitude: 108.92861, timezone: "Asia/Shanghai" },
  { name: "哈尔滨", admin1: "黑龙江省", country: "中国", latitude: 45.75, longitude: 126.65, timezone: "Asia/Shanghai" },
  { name: "三亚", admin1: "海南省", country: "中国", latitude: 18.24306, longitude: 109.505, timezone: "Asia/Shanghai" },
  { name: "拉萨", admin1: "西藏自治区", country: "中国", latitude: 29.65, longitude: 91.1, timezone: "Asia/Shanghai" },
];

export const NOTICES = [
  "找一种你没注意过的绿色",
  "听一下房间里最远的那个声音",
  "看看谁的窗户还亮着",
  "摸一摸今天碰到的第一种温度",
  "把肩放下来，停三秒",
  "找一个圆的东西",
  "闻一闻此刻空气里有什么",
  "给今天起一个只有两个字的名字",
  "留意一阵风从哪边来",
  "看云的边缘，而不是云本身",
  "找出一种重复的节奏",
  "记得喝一口水",
  "看自己的影子落在哪里",
  "找一扇和你这扇不一样的窗",
  "听一句没有说完的话",
  "数到七，只数脚步或雨点",
  "让眼睛在最远处停一会儿",
  "找一个正在慢慢变化的东西",
  "把口袋里的东西拿出来看一眼",
  "注意光落在手上的形状",
  "找一种暖的颜色",
  "听别人笑一声",
  "看看植物的新叶朝向哪",
  "给路过的颜色起个名字",
  "把今天最小的一件好事记住",
  "看天空最高的地方",
  "找一条水平的线",
  "留意谁在等谁",
  "让手指碰一下冰或热",
  "在窗上找一个倒影",
];

export const PAINTINGS = {
  dawn: { clear: "破晓", partly: "晨云", overcast: "灰晨", fog: "晨雾", rain: "晨雨", snow: "晨雪", thunder: "晨雷" },
  day: { clear: "晴湖", partly: "云影", overcast: "阴天", fog: "雾锁湖山", rain: "雨意", snow: "雪霁", thunder: "雷雨" },
  dusk: { clear: "落日", partly: "晚云", overcast: "暮霭", fog: "暮雾", rain: "暮雨", snow: "暮雪", thunder: "暮雷" },
  night: { clear: "月夜", partly: "星云", overcast: "夜云", fog: "夜雾", rain: "夜雨", snow: "夜雪", thunder: "夜雷" },
};

export const WIND_DIRS = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
export const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

export const SKY = [
  { t: 0, top: [18, 36, 78], bottom: [28, 48, 92] },
  { t: 5, top: [46, 62, 120], bottom: [232, 168, 132] },
  { t: 6.4, top: [255, 196, 150], bottom: [255, 228, 196] },
  { t: 8.5, top: [58, 112, 186], bottom: [186, 216, 232] },
  { t: 15.5, top: [46, 104, 178], bottom: [168, 206, 226] },
  { t: 17.3, top: [232, 120, 96], bottom: [255, 196, 150] },
  { t: 19, top: [72, 48, 110], bottom: [214, 132, 108] },
  { t: 21, top: [16, 28, 64], bottom: [36, 52, 96] },
  { t: 24, top: [18, 36, 78], bottom: [28, 48, 92] },
];

export const PLANE_SVG = `<svg viewBox="0 0 64 64" width="48" height="48" aria-hidden="true"><path fill="#f7f1e4" stroke="#c3b29a" stroke-width="1.5" d="M6 32 L58 12 L36 54 L28 36 Z"/><path fill="#efe4d2" stroke="#c3b29a" stroke-width="1" d="M28 36 L58 12 L26 34 Z"/></svg>`;

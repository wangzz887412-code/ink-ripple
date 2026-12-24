(function (root) {
  'use strict';

  const NS = (root.InkRipple = root.InkRipple || {});

  const WORLD_W = 960;
  const WORLD_H = 560;

  const THEMES = [
    { id: 'paper', label: '晴宣' },
    { id: 'mist', label: '烟雨' },
    { id: 'moon', label: '月夜' }
  ];

  const WEATHERS = [
    { id: 'calm', label: '晴澜' },
    { id: 'rain', label: '烟雨' },
    { id: 'wind', label: '清风' },
    { id: 'snow', label: '飞雪' },
    { id: 'petals', label: '花雨' },
    { id: 'mist', label: '岚雾' }
  ];

  const LEVELS = [
    {
      id: 0,
      shortName: '一·初试轻舟',
      name: '初试轻舟',
      zen: false,
      par: 5,
      scaleMode: 'gong',
      defaultTheme: 'paper',
      defaultWeather: 'calm',
      hint: '轻点激起小涟，长按蓄力大波；推舟拾尽落花，亦可观游鲤戏水',
      poem: '一叶扁舟随墨去，清风微动水纹开',
      sealText: '初渡',
      mechanicTag: '初试',
      fragment: { id: 'frag-0', x: 760, y: 120, title: '初渡手记', verse: '落墨成涟，初见一叶轻舟浮于清波。' },
      start: { x: 118, y: 280, angle: 0 },
      harbor: { x: 845, y: 280, r: 38 },
      petals: [
        { x: 315, y: 230 },
        { x: 505, y: 330 },
        { x: 685, y: 245 }
      ],
      rocks: [
        { x: 425, y: 120, r: 36, seed: 11 },
        { x: 595, y: 450, r: 40, seed: 23 }
      ],
      lotuses: [
        { x: 165, y: 105, r: 30, angle: 0.4, movable: false },
        { x: 215, y: 138, r: 22, angle: 1.9, movable: true },
        { x: 760, y: 455, r: 32, angle: 2.6, movable: false },
        { x: 815, y: 418, r: 21, angle: 0.9, movable: true }
      ],
      currents: [],
      vortices: [],
      koi: [
        { x: 460, y: 250, angle: 0.45, size: 14, variant: 1 }
      ]
    },
    {
      id: 1,
      shortName: '二·鱼戏曲溪',
      name: '鱼戏曲溪',
      zen: false,
      par: 7,
      scaleMode: 'zhi',
      defaultTheme: 'paper',
      defaultWeather: 'petals',
      hint: '双鲤穿石戏花，轻涟可引鱼近，重波可惊鱼避，巧借石壁回弹',
      poem: '曲溪回转石生烟，双鲤衔红落画船',
      sealText: '鱼戏',
      mechanicTag: '锦鲤',
      fragment: { id: 'frag-1', x: 205, y: 245, title: '曲溪观鱼', verse: '双鲤戏红瓣，水底墨影随波缓转。' },
      start: { x: 115, y: 445, angle: -0.3 },
      harbor: { x: 850, y: 125, r: 38 },
      petals: [
        { x: 255, y: 385 },
        { x: 445, y: 345 },
        { x: 495, y: 185 },
        { x: 695, y: 145 }
      ],
      rocks: [
        { x: 305, y: 210, r: 50, seed: 31 },
        { x: 360, y: 252, r: 36, seed: 47 },
        { x: 615, y: 365, r: 52, seed: 53 },
        { x: 560, y: 315, r: 35, seed: 67 },
        { x: 155, y: 115, r: 40, seed: 71 },
        { x: 805, y: 455, r: 44, seed: 83 }
      ],
      lotuses: [
        { x: 195, y: 165, r: 25, angle: 1.2, movable: false },
        { x: 745, y: 430, r: 28, angle: 3.1, movable: false },
        { x: 655, y: 458, r: 20, angle: 0.2, movable: true }
      ],
      currents: [],
      vortices: [],
      koi: [
        { x: 380, y: 380, angle: -0.6, size: 13.5, variant: 2 },
        { x: 590, y: 175, angle: 2.5, size: 14.5, variant: 0 }
      ]
    },
    {
      id: 2,
      shortName: '三·落花随流',
      name: '落花随流',
      zen: false,
      par: 7,
      scaleMode: 'gong',
      defaultTheme: 'paper',
      defaultWeather: 'wind',
      hint: '清风拂水、溪流顺送，顺势蓄波可一苇渡溪，留心落花随风微移',
      poem: '落花有意随流水，轻棹乘风过浅滩',
      sealText: '随流',
      mechanicTag: '清风',
      fragment: { id: 'frag-2', x: 830, y: 235, title: '乘风记', verse: '顺溪而下不必费力，一缕清风抵千桨。' },
      start: { x: 110, y: 145, angle: 0.1 },
      harbor: { x: 845, y: 415, r: 38 },
      petals: [
        { x: 265, y: 145 },
        { x: 465, y: 155 },
        { x: 625, y: 265 },
        { x: 495, y: 415 },
        { x: 695, y: 415 }
      ],
      rocks: [
        { x: 470, y: 285, r: 45, seed: 97 },
        { x: 255, y: 415, r: 45, seed: 103 },
        { x: 725, y: 135, r: 42, seed: 113 }
      ],
      lotuses: [
        { x: 135, y: 365, r: 28, angle: 0.7, movable: false },
        { x: 185, y: 470, r: 24, angle: 2.3, movable: true },
        { x: 825, y: 120, r: 28, angle: 4.1, movable: false }
      ],
      currents: [
        { x: 155, y: 75, w: 395, h: 155, vx: 36, vy: 7 },
        { x: 415, y: 335, w: 385, h: 155, vx: 36, vy: -4 }
      ],
      vortices: [],
      koi: [
        { x: 350, y: 220, angle: 0.2, size: 13, variant: 3 },
        { x: 610, y: 380, angle: -2.4, size: 14, variant: 1 }
      ]
    },
    {
      id: 3,
      shortName: '四·烟雨青萍',
      name: '烟雨青萍',
      zen: false,
      par: 8,
      scaleMode: 'yu',
      defaultTheme: 'mist',
      defaultWeather: 'rain',
      hint: '微雨打萍，浮荷可被墨波与船身轻轻推开；点荷如珠落玉盘',
      poem: '烟雨朦胧青萍动，细雨敲荷碎玉声',
      sealText: '烟雨',
      mechanicTag: '浮萍',
      fragment: { id: 'frag-3', x: 465, y: 110, title: '听雨录', verse: '细雨打青萍，如珠落玉盘声声入耳。' },
      start: { x: 110, y: 280, angle: 0 },
      harbor: { x: 850, y: 280, r: 38 },
      petals: [
        { x: 295, y: 185 },
        { x: 465, y: 285 },
        { x: 520, y: 405 },
        { x: 690, y: 225 }
      ],
      rocks: [
        { x: 360, y: 395, r: 44, seed: 191 },
        { x: 585, y: 155, r: 44, seed: 199 }
      ],
      lotuses: [
        { x: 260, y: 280, r: 28, angle: 0.5, movable: true },
        { x: 385, y: 225, r: 30, angle: 1.8, movable: true },
        { x: 485, y: 335, r: 27, angle: 2.9, movable: true },
        { x: 615, y: 295, r: 30, angle: 4.1, movable: true },
        { x: 725, y: 345, r: 26, angle: 0.9, movable: true },
        { x: 165, y: 115, r: 32, angle: 2.2, movable: false },
        { x: 790, y: 455, r: 30, angle: 3.6, movable: false }
      ],
      currents: [],
      vortices: [],
      koi: [
        { x: 330, y: 290, angle: -0.5, size: 13.5, variant: 4 },
        { x: 650, y: 240, angle: 2.2, size: 14, variant: 2 }
      ]
    },
    {
      id: 4,
      shortName: '五·漩涡渡口',
      name: '漩涡渡口',
      zen: false,
      par: 8,
      scaleMode: 'yu',
      defaultTheme: 'moon',
      defaultWeather: 'calm',
      hint: '月夜江心墨涡缓旋，顺切线借力绕拾落花，莫与旋流硬抗',
      poem: '月照江心回墨浪，一盏孤灯引渡头',
      sealText: '夜渡',
      mechanicTag: '漩涡',
      fragment: { id: 'frag-4', x: 480, y: 500, title: '江心月', verse: '江心墨涡虽深，借切线之力反可御风而行。' },
      start: { x: 105, y: 280, angle: 0 },
      harbor: { x: 855, y: 280, r: 38 },
      petals: [
        { x: 305, y: 235 },
        { x: 480, y: 135 },
        { x: 650, y: 235 },
        { x: 480, y: 425 },
        { x: 735, y: 325 }
      ],
      rocks: [
        { x: 310, y: 95, r: 40, seed: 127 },
        { x: 650, y: 95, r: 40, seed: 137 },
        { x: 310, y: 465, r: 40, seed: 149 },
        { x: 650, y: 465, r: 40, seed: 157 }
      ],
      lotuses: [
        { x: 165, y: 110, r: 26, angle: 1.5, movable: false },
        { x: 170, y: 455, r: 28, angle: 2.8, movable: false },
        { x: 790, y: 115, r: 25, angle: 0.5, movable: true },
        { x: 795, y: 450, r: 27, angle: 3.9, movable: true }
      ],
      currents: [],
      vortices: [
        { x: 480, y: 280, r: 225, swirl: 48, pull: 9 }
      ],
      koi: [
        { x: 390, y: 195, angle: 0.5, size: 14, variant: 3 },
        { x: 575, y: 365, angle: -2.5, size: 13.5, variant: 2 }
      ]
    },
    {
      id: 5,
      shortName: '六·锦鲤跃津',
      name: '锦鲤跃津',
      zen: false,
      par: 10,
      scaleMode: 'zhi',
      defaultTheme: 'mist',
      defaultWeather: 'wind',
      hint: '流、涡、风与三鲤同聚渡津；善用长按蓄波破浪，步步为营',
      poem: '长风破浪三鲤跃，万里津头见远灯',
      sealText: '跃津',
      mechanicTag: '综合',
      fragment: { id: 'frag-5', x: 835, y: 365, title: '津头灯', verse: '风流涡鱼齐聚渡口，唯静心者可见灯火。' },
      start: { x: 105, y: 435, angle: -0.25 },
      harbor: { x: 855, y: 125, r: 38 },
      petals: [
        { x: 255, y: 410 },
        { x: 350, y: 215 },
        { x: 515, y: 150 },
        { x: 620, y: 375 },
        { x: 745, y: 235 }
      ],
      rocks: [
        { x: 235, y: 150, r: 44, seed: 211 },
        { x: 485, y: 445, r: 46, seed: 223 },
        { x: 760, y: 430, r: 42, seed: 229 }
      ],
      lotuses: [
        { x: 315, y: 325, r: 26, angle: 1.1, movable: true },
        { x: 665, y: 165, r: 27, angle: 2.7, movable: true },
        { x: 150, y: 105, r: 28, angle: 0.3, movable: false }
      ],
      currents: [
        { x: 140, y: 360, w: 280, h: 135, vx: 38, vy: -12 },
        { x: 560, y: 80, w: 260, h: 125, vx: 34, vy: 4 }
      ],
      vortices: [
        { x: 490, y: 265, r: 175, swirl: 44, pull: 8 }
      ],
      koi: [
        { x: 295, y: 350, angle: -0.4, size: 13.5, variant: 1 },
        { x: 525, y: 220, angle: 1.6, size: 14.5, variant: 2 },
        { x: 685, y: 310, angle: -2.1, size: 13, variant: 3 }
      ]
    },
    {
      id: 6,
      shortName: '七·空谷回声',
      name: '空谷回声',
      zen: false,
      par: 7,
      scaleMode: 'zhi',
      defaultTheme: 'paper',
      defaultWeather: 'mist',
      hint: '水波触及青玉回声石会激起二次共振涟漪，巧借回声隔石推舟',
      poem: '空谷清音传玉磬，一澜回荡渡重山',
      sealText: '回声',
      mechanicTag: '回声石',
      fragment: { id: 'frag-6', x: 185, y: 295, title: '空谷玉音', verse: '清波触玉而生回响，隔山亦可推舟。' },
      start: { x: 112, y: 425, angle: -0.2 },
      harbor: { x: 850, y: 140, r: 38 },
      petals: [
        { x: 285, y: 390 },
        { x: 465, y: 245 },
        { x: 645, y: 315 },
        { x: 740, y: 165 }
      ],
      rocks: [
        { x: 385, y: 355, r: 46, seed: 241 },
        { x: 565, y: 175, r: 44, seed: 251 }
      ],
      echoStones: [
        { x: 255, y: 215, r: 25 },
        { x: 660, y: 415, r: 25 }
      ],
      lanterns: [],
      gates: [],
      lotuses: [
        { x: 165, y: 120, r: 28, angle: 0.7, movable: false },
        { x: 805, y: 445, r: 26, angle: 2.3, movable: true }
      ],
      currents: [],
      vortices: [],
      koi: [
        { x: 455, y: 365, angle: -0.5, size: 14, variant: 0 },
        { x: 625, y: 215, angle: 2.4, size: 13.5, variant: 3 }
      ]
    },
    {
      id: 7,
      shortName: '八·点灯开闸',
      name: '点灯开闸',
      zen: false,
      par: 8,
      scaleMode: 'gong',
      defaultTheme: 'mist',
      defaultWeather: 'rain',
      hint: '墨竹闸门封锁渡口，以水波点亮两座水中引路石灯，竹闸自散',
      poem: '烟波双灯明古渡，墨竹轻开见归舟',
      sealText: '开闸',
      mechanicTag: '石灯闸',
      fragment: { id: 'frag-7', x: 255, y: 465, title: '古渡明灯', verse: '双灯映水，封津之墨竹遂化清岚散去。' },
      start: { x: 115, y: 280, angle: 0 },
      harbor: { x: 855, y: 280, r: 38 },
      petals: [
        { x: 300, y: 185 },
        { x: 470, y: 375 },
        { x: 635, y: 275 },
        { x: 765, y: 280 }
      ],
      rocks: [
        { x: 410, y: 195, r: 38, seed: 263 },
        { x: 495, y: 460, r: 40, seed: 271 },
        { x: 700, y: 105, r: 42, seed: 277 },
        { x: 700, y: 455, r: 42, seed: 283 }
      ],
      echoStones: [
        { x: 545, y: 165, r: 23 }
      ],
      lanterns: [
        { id: 'l1', x: 325, y: 420, r: 20, gateId: 'g1' },
        { id: 'l2', x: 580, y: 120, r: 20, gateId: 'g1' }
      ],
      gates: [
        { id: 'g1', x1: 700, y1: 148, x2: 700, y2: 412 }
      ],
      lotuses: [
        { x: 210, y: 110, r: 26, angle: 1.1, movable: false },
        { x: 420, y: 300, r: 25, angle: 2.8, movable: true }
      ],
      currents: [],
      vortices: [],
      koi: [
        { x: 350, y: 275, angle: 0.3, size: 14, variant: 1 },
        { x: 615, y: 355, angle: -2.2, size: 13.5, variant: 4 }
      ]
    },
    {
      id: 8,
      shortName: '九·星澜玉关',
      name: '星澜玉关',
      zen: false,
      par: 10,
      scaleMode: 'yu',
      defaultTheme: 'moon',
      defaultWeather: 'snow',
      hint: '月夜星澜，先借回声与漩涡点亮双灯破墨关，再破浪入渡口',
      poem: '星沉玉关千重浪，一灯破墨照归帆',
      sealText: '玉关',
      mechanicTag: '雪夜关',
      fragment: { id: 'frag-8', x: 475, y: 90, title: '飞雪破关', verse: '寒雪漫江，唯灯火与玉石共鸣指引归途。' },
      start: { x: 108, y: 430, angle: -0.25 },
      harbor: { x: 855, y: 145, r: 38 },
      petals: [
        { x: 260, y: 375 },
        { x: 435, y: 160 },
        { x: 545, y: 390 },
        { x: 755, y: 255 }
      ],
      rocks: [
        { x: 245, y: 175, r: 40, seed: 293 },
        { x: 660, y: 395, r: 44, seed: 307 },
        { x: 745, y: 45, r: 36, seed: 311 }
      ],
      echoStones: [
        { x: 330, y: 260, r: 24 },
        { x: 635, y: 215, r: 24 }
      ],
      lanterns: [
        { id: 'l1', x: 205, y: 105, r: 20, gateId: 'g1' },
        { id: 'l2', x: 575, y: 465, r: 20, gateId: 'g1' }
      ],
      gates: [
        { id: 'g1', x1: 715, y1: 85, x2: 715, y2: 335 }
      ],
      lotuses: [
        { x: 165, y: 305, r: 24, angle: 0.4, movable: true },
        { x: 810, y: 435, r: 28, angle: 2.5, movable: false }
      ],
      currents: [],
      vortices: [
        { x: 475, y: 275, r: 165, swirl: 42, pull: 7 }
      ],
      koi: [
        { x: 390, y: 325, angle: -0.4, size: 14, variant: 2 },
        { x: 530, y: 195, angle: 1.9, size: 14.5, variant: 3 },
        { x: 785, y: 330, angle: -1.6, size: 13, variant: 0 }
      ]
    },
    {
      id: 9,
      shortName: '十·编钟鸣涧',
      name: '编钟鸣涧',
      zen: false,
      par: 9,
      scaleMode: 'gong',
      defaultTheme: 'mist',
      defaultWeather: 'calm',
      hint: '依「宫→商→角」顺序以水波依次敲响水中青铜编钟，乐成则墨闸洞开',
      poem: '宫商角羽鸣清涧，一曲水云开玉门',
      sealText: '编钟',
      mechanicTag: '五声编钟',
      fragment: { id: 'frag-9', x: 485, y: 485, title: '清涧雅乐', verse: '礼乐寓于水波，循宫商角之序方得开门清韵。' },
      start: { x: 110, y: 285, angle: 0 },
      harbor: { x: 855, y: 280, r: 38 },
      petals: [
        { x: 270, y: 285 },
        { x: 465, y: 245 },
        { x: 635, y: 315 },
        { x: 775, y: 280 }
      ],
      rocks: [
        { x: 355, y: 430, r: 42, seed: 317 },
        { x: 560, y: 120, r: 40, seed: 331 },
        { x: 705, y: 95, r: 40, seed: 337 },
        { x: 705, y: 465, r: 40, seed: 347 }
      ],
      echoStones: [
        { x: 505, y: 355, r: 23 }
      ],
      lanterns: [],
      chimes: [
        { id: 'c1', order: 1, label: '宫', x: 255, y: 145, r: 22, gateId: 'cg1' },
        { id: 'c2', order: 2, label: '商', x: 455, y: 125, r: 22, gateId: 'cg1' },
        { id: 'c3', order: 3, label: '角', x: 595, y: 425, r: 22, gateId: 'cg1' }
      ],
      gates: [
        { id: 'cg1', x1: 705, y1: 140, x2: 705, y2: 420 }
      ],
      lotuses: [
        { x: 175, y: 445, r: 26, angle: 0.9, movable: false },
        { x: 390, y: 295, r: 24, angle: 2.2, movable: true }
      ],
      currents: [],
      vortices: [],
      koi: [
        { x: 355, y: 215, angle: 0.4, size: 14, variant: 1 },
        { x: 590, y: 245, angle: -2.1, size: 13.5, variant: 3 }
      ]
    },
    {
      id: 10,
      shortName: '十一·双舟并渡',
      name: '双舟并渡',
      zen: false,
      par: 10,
      scaleMode: 'yu',
      defaultTheme: 'moon',
      defaultWeather: 'petals',
      hint: '双舟同受一水涟漪，巧选落波点并驱双舟拾尽落花，齐泊南北双渡口',
      poem: '双舟并影渡清波，两盏渔灯共月明',
      sealText: '双渡',
      mechanicTag: '双舟并渡',
      fragment: { id: 'frag-10', x: 480, y: 280, title: '双影归灯', verse: '同舟共济易，双舟同波难；一涟分南北，灯火共团圆。' },
      start: { x: 118, y: 165, angle: 0.08 },
      twinStart: { x: 118, y: 395, angle: -0.08 },
      harbor: { x: 848, y: 160, r: 38 },
      twinHarbor: { x: 848, y: 400, r: 38 },
      petals: [
        { x: 315, y: 155 },
        { x: 315, y: 405 },
        { x: 645, y: 165 },
        { x: 645, y: 395 }
      ],
      rocks: [
        { x: 480, y: 120, r: 34, seed: 353 },
        { x: 480, y: 440, r: 34, seed: 359 }
      ],
      echoStones: [
        { x: 255, y: 280, r: 24 },
        { x: 705, y: 280, r: 24 }
      ],
      lanterns: [],
      chimes: [],
      gates: [],
      lotuses: [
        { x: 165, y: 280, r: 24, angle: 0.5, movable: true },
        { x: 795, y: 280, r: 24, angle: 2.6, movable: true }
      ],
      currents: [],
      vortices: [],
      koi: [
        { x: 420, y: 235, angle: 0.5, size: 13.5, variant: 2 },
        { x: 540, y: 325, angle: -2.4, size: 14, variant: 0 }
      ]
    },
    {
      id: 11,
      shortName: '禅·自由戏水',
      name: '禅意自由戏水',
      zen: true,
      par: 0,
      scaleMode: 'yu',
      defaultTheme: 'paper',
      defaultWeather: 'calm',
      hint: '无拘无束 · 可自由切换画境与天象，轻点引鲤相随，触回声石听玉磬清音',
      poem: '鱼戏新荷动，墨开清韵长',
      sealText: '禅意',
      mechanicTag: '自由',
      start: null,
      harbor: null,
      petals: [],
      rocks: [
        { x: 145, y: 130, r: 42, seed: 163 },
        { x: 825, y: 435, r: 46, seed: 179 }
      ],
      echoStones: [
        { x: 480, y: 280, r: 24 }
      ],
      lanterns: [],
      chimes: [],
      gates: [],
      lotuses: [
        { x: 215, y: 165, r: 34, angle: 0.6, movable: false },
        { x: 175, y: 215, r: 22, angle: 2.1, movable: true },
        { x: 755, y: 400, r: 36, angle: 3.3, movable: false },
        { x: 795, y: 340, r: 24, angle: 1.2, movable: true },
        { x: 760, y: 120, r: 30, angle: 4.5, movable: true },
        { x: 180, y: 450, r: 32, angle: 5.2, movable: true }
      ],
      currents: [],
      vortices: [],
      koi: [
        { x: 300, y: 220, angle: 0.3, size: 15, variant: 0 },
        { x: 460, y: 170, angle: 1.2, size: 13, variant: 1 },
        { x: 610, y: 260, angle: 2.7, size: 15.5, variant: 2 },
        { x: 410, y: 360, angle: -0.9, size: 13.5, variant: 3 },
        { x: 560, y: 420, angle: -2.2, size: 12.5, variant: 4 },
        { x: 260, y: 370, angle: 0.8, size: 14, variant: 2 },
        { x: 680, y: 190, angle: 3.0, size: 12.5, variant: 0 },
        { x: 490, y: 290, angle: -0.2, size: 14.5, variant: 1 }
      ]
    }
  ];

  NS.WORLD_W = WORLD_W;
  NS.WORLD_H = WORLD_H;
  NS.THEMES = THEMES;
  NS.WEATHERS = WEATHERS;
  NS.LEVELS = LEVELS;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { WORLD_W, WORLD_H, THEMES, WEATHERS, LEVELS };
  }
})(typeof window !== 'undefined' ? window : globalThis);

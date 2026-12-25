// Справочник регионов КНР (провинции -> города) и КПП въезда (Яньбянь).
// Поля: name — название с s.nia.gov.cn (как в форме NIA), ru — по-русски, en — латиницей (пиньинь).
// Источник: s.nia.gov.cn — /foreigner/entryCountry/getTlfwByRule/v1 (ruleId=720) и /foreigner/rjdjCode/getKA/v1 (type=4, cityCode=222400).
window.NIA_REGIONS = {
 "provinces": [
  {
   "code": "110000",
   "name": "北京市",
   "ru": "Пекин",
   "en": "Beijing",
   "children": []
  },
  {
   "code": "120000",
   "name": "天津市",
   "ru": "Тяньцзинь",
   "en": "Tianjin",
   "children": []
  },
  {
   "code": "130000",
   "name": "河北省",
   "ru": "Хэбэй",
   "en": "Hebei",
   "children": [
    {
     "code": "130100",
     "name": "石家庄市",
     "ru": "Шицзячжуан",
     "en": "Shijiazhuang"
    },
    {
     "code": "130200",
     "name": "唐山市",
     "ru": "Таншань",
     "en": "Tangshan"
    },
    {
     "code": "130300",
     "name": "秦皇岛市",
     "ru": "Циньхуандао",
     "en": "Qinhuangdao"
    },
    {
     "code": "130400",
     "name": "邯郸市",
     "ru": "Ханьдань",
     "en": "Handan"
    },
    {
     "code": "130500",
     "name": "邢台市",
     "ru": "Синтай",
     "en": "Xingtai"
    },
    {
     "code": "130600",
     "name": "保定市",
     "ru": "Баодин",
     "en": "Baoding"
    },
    {
     "code": "130700",
     "name": "张家口市",
     "ru": "Чжанцзякоу",
     "en": "Zhangjiakou"
    },
    {
     "code": "130800",
     "name": "承德市",
     "ru": "Чэндэ",
     "en": "Chengde"
    },
    {
     "code": "130900",
     "name": "沧州市",
     "ru": "Цанчжоу",
     "en": "Cangzhou"
    },
    {
     "code": "131000",
     "name": "廊坊市",
     "ru": "Ланфан",
     "en": "Langfang"
    },
    {
     "code": "131100",
     "name": "衡水市",
     "ru": "Хэншуй",
     "en": "Hengshui"
    },
    {
     "code": "131200",
     "name": "雄安新区",
     "ru": "Новый район Сюнъань",
     "en": "Xiong'an New Area"
    }
   ]
  },
  {
   "code": "140000",
   "name": "山西省",
   "ru": "Шаньси",
   "en": "Shanxi",
   "children": [
    {
     "code": "140100",
     "name": "太原市",
     "ru": "Тайюань",
     "en": "Taiyuan"
    },
    {
     "code": "140200",
     "name": "大同市",
     "ru": "Датун",
     "en": "Datong"
    },
    {
     "code": "140300",
     "name": "阳泉市",
     "ru": "Янцюань",
     "en": "Yangquan"
    },
    {
     "code": "140400",
     "name": "长治市",
     "ru": "Чанчжи",
     "en": "Changzhi"
    },
    {
     "code": "140500",
     "name": "晋城市",
     "ru": "Цзиньчэн",
     "en": "Jincheng"
    },
    {
     "code": "140600",
     "name": "朔州市",
     "ru": "Шочжоу",
     "en": "Shuozhou"
    },
    {
     "code": "140700",
     "name": "晋中市",
     "ru": "Цзиньчжун",
     "en": "Jinzhong"
    },
    {
     "code": "140800",
     "name": "运城市",
     "ru": "Юньчэн",
     "en": "Yuncheng"
    },
    {
     "code": "140900",
     "name": "忻州市",
     "ru": "Синьчжоу",
     "en": "Xinzhou"
    },
    {
     "code": "141000",
     "name": "临汾市",
     "ru": "Линьфэнь",
     "en": "Linfen"
    },
    {
     "code": "141100",
     "name": "吕梁市",
     "ru": "Люйлян",
     "en": "Lüliang"
    }
   ]
  },
  {
   "code": "150000",
   "name": "内蒙古自治区",
   "ru": "Внутренняя Монголия",
   "en": "Inner Mongolia",
   "children": [
    {
     "code": "150100",
     "name": "呼和浩特市",
     "ru": "Хух-Хото",
     "en": "Hohhot"
    },
    {
     "code": "150200",
     "name": "包头市",
     "ru": "Баотоу",
     "en": "Baotou"
    },
    {
     "code": "150300",
     "name": "乌海市",
     "ru": "Ухай",
     "en": "Wuhai"
    },
    {
     "code": "150400",
     "name": "赤峰市",
     "ru": "Чифэн",
     "en": "Chifeng"
    },
    {
     "code": "150500",
     "name": "通辽市",
     "ru": "Тунляо",
     "en": "Tongliao"
    },
    {
     "code": "150600",
     "name": "鄂尔多斯市",
     "ru": "Ордос",
     "en": "Ordos"
    },
    {
     "code": "150700",
     "name": "呼伦贝尔市",
     "ru": "Хулун-Буир",
     "en": "Hulunbuir"
    },
    {
     "code": "150800",
     "name": "巴彦淖尔市",
     "ru": "Баян-Нур",
     "en": "Bayannur"
    },
    {
     "code": "150900",
     "name": "乌兰察布市",
     "ru": "Уланчаб",
     "en": "Ulanqab"
    },
    {
     "code": "152200",
     "name": "兴安盟",
     "ru": "Хинган (Синъань)",
     "en": "Hinggan (Xing'an)"
    },
    {
     "code": "152500",
     "name": "锡林郭勒盟",
     "ru": "Шилин-Гол",
     "en": "Xilingol"
    },
    {
     "code": "152900",
     "name": "阿拉善盟",
     "ru": "Алашань",
     "en": "Alxa"
    }
   ]
  },
  {
   "code": "210000",
   "name": "辽宁省",
   "ru": "Ляонин",
   "en": "Liaoning",
   "children": [
    {
     "code": "210100",
     "name": "沈阳市",
     "ru": "Шэньян",
     "en": "Shenyang"
    },
    {
     "code": "210200",
     "name": "大连市",
     "ru": "Далянь",
     "en": "Dalian"
    },
    {
     "code": "210300",
     "name": "鞍山市",
     "ru": "Аньшань",
     "en": "Anshan"
    },
    {
     "code": "210400",
     "name": "抚顺市",
     "ru": "Фушунь",
     "en": "Fushun"
    },
    {
     "code": "210500",
     "name": "本溪市",
     "ru": "Бэньси",
     "en": "Benxi"
    },
    {
     "code": "210600",
     "name": "丹东市",
     "ru": "Даньдун",
     "en": "Dandong"
    },
    {
     "code": "210700",
     "name": "锦州市",
     "ru": "Цзиньчжоу",
     "en": "Jinzhou"
    },
    {
     "code": "210800",
     "name": "营口市",
     "ru": "Инкоу",
     "en": "Yingkou"
    },
    {
     "code": "210900",
     "name": "阜新市",
     "ru": "Фусинь",
     "en": "Fuxin"
    },
    {
     "code": "211000",
     "name": "辽阳市",
     "ru": "Ляоян",
     "en": "Liaoyang"
    },
    {
     "code": "211100",
     "name": "盘锦市",
     "ru": "Паньцзинь",
     "en": "Panjin"
    },
    {
     "code": "211200",
     "name": "铁岭市",
     "ru": "Телин",
     "en": "Tieling"
    },
    {
     "code": "211300",
     "name": "朝阳市",
     "ru": "Чаоян",
     "en": "Chaoyang"
    },
    {
     "code": "211400",
     "name": "葫芦岛市",
     "ru": "Хулудао",
     "en": "Huludao"
    }
   ]
  },
  {
   "code": "220000",
   "name": "吉林省",
   "ru": "Цзилинь",
   "en": "Jilin",
   "children": [
    {
     "code": "220100",
     "name": "长春市",
     "ru": "Чанчунь",
     "en": "Changchun"
    },
    {
     "code": "220200",
     "name": "吉林市",
     "ru": "Цзилинь (город)",
     "en": "Jilin City"
    },
    {
     "code": "220300",
     "name": "四平市",
     "ru": "Сыпин",
     "en": "Siping"
    },
    {
     "code": "220400",
     "name": "辽源市",
     "ru": "Ляоюань",
     "en": "Liaoyuan"
    },
    {
     "code": "220500",
     "name": "通化市",
     "ru": "Тунхуа",
     "en": "Tonghua"
    },
    {
     "code": "220600",
     "name": "白山市",
     "ru": "Байшань",
     "en": "Baishan"
    },
    {
     "code": "220700",
     "name": "松原市",
     "ru": "Сунъюань",
     "en": "Songyuan"
    },
    {
     "code": "220800",
     "name": "白城市",
     "ru": "Байчэн",
     "en": "Baicheng"
    },
    {
     "code": "222400",
     "name": "延边朝鲜族自治州",
     "ru": "Яньбянь-Корейский автономный округ",
     "en": "Yanbian"
    }
   ]
  },
  {
   "code": "230000",
   "name": "黑龙江省",
   "ru": "Хэйлунцзян",
   "en": "Heilongjiang",
   "children": [
    {
     "code": "230100",
     "name": "哈尔滨市",
     "ru": "Харбин",
     "en": "Harbin"
    },
    {
     "code": "230200",
     "name": "齐齐哈尔市",
     "ru": "Цицикар",
     "en": "Qiqihar"
    },
    {
     "code": "230300",
     "name": "鸡西市",
     "ru": "Цзиси",
     "en": "Jixi"
    },
    {
     "code": "230400",
     "name": "鹤岗市",
     "ru": "Хэган",
     "en": "Hegang"
    },
    {
     "code": "230500",
     "name": "双鸭山市",
     "ru": "Шуанъяшань",
     "en": "Shuangyashan"
    },
    {
     "code": "230600",
     "name": "大庆市",
     "ru": "Дацин",
     "en": "Daqing"
    },
    {
     "code": "230700",
     "name": "伊春市",
     "ru": "Ичунь",
     "en": "Yichun"
    },
    {
     "code": "230800",
     "name": "佳木斯市",
     "ru": "Цзямусы",
     "en": "Jiamusi"
    },
    {
     "code": "230900",
     "name": "七台河市",
     "ru": "Цитайхэ",
     "en": "Qitaihe"
    },
    {
     "code": "231000",
     "name": "牡丹江市",
     "ru": "Муданьцзян",
     "en": "Mudanjiang"
    },
    {
     "code": "231100",
     "name": "黑河市",
     "ru": "Хэйхэ",
     "en": "Heihe"
    },
    {
     "code": "231200",
     "name": "绥化市",
     "ru": "Суйхуа",
     "en": "Suihua"
    },
    {
     "code": "232700",
     "name": "大兴安岭地区",
     "ru": "Округ Дасинъаньлин",
     "en": "Daxing'anling"
    }
   ]
  },
  {
   "code": "310000",
   "name": "上海市",
   "ru": "Шанхай",
   "en": "Shanghai",
   "children": []
  },
  {
   "code": "320000",
   "name": "江苏省",
   "ru": "Цзянсу",
   "en": "Jiangsu",
   "children": [
    {
     "code": "320100",
     "name": "南京市",
     "ru": "Нанкин",
     "en": "Nanjing"
    },
    {
     "code": "320200",
     "name": "无锡市",
     "ru": "Уси",
     "en": "Wuxi"
    },
    {
     "code": "320300",
     "name": "徐州市",
     "ru": "Сюйчжоу",
     "en": "Xuzhou"
    },
    {
     "code": "320400",
     "name": "常州市",
     "ru": "Чанчжоу",
     "en": "Changzhou"
    },
    {
     "code": "320500",
     "name": "苏州市",
     "ru": "Сучжоу",
     "en": "Suzhou"
    },
    {
     "code": "320600",
     "name": "南通市",
     "ru": "Наньтун",
     "en": "Nantong"
    },
    {
     "code": "320700",
     "name": "连云港市",
     "ru": "Ляньюньган",
     "en": "Lianyungang"
    },
    {
     "code": "320800",
     "name": "淮安市",
     "ru": "Хуайань",
     "en": "Huai'an"
    },
    {
     "code": "320900",
     "name": "盐城市",
     "ru": "Яньчэн",
     "en": "Yancheng"
    },
    {
     "code": "321000",
     "name": "扬州市",
     "ru": "Янчжоу",
     "en": "Yangzhou"
    },
    {
     "code": "321100",
     "name": "镇江市",
     "ru": "Чжэньцзян",
     "en": "Zhenjiang"
    },
    {
     "code": "321200",
     "name": "泰州市",
     "ru": "Тайчжоу",
     "en": "Taizhou"
    },
    {
     "code": "321300",
     "name": "宿迁市",
     "ru": "Суцянь",
     "en": "Suqian"
    }
   ]
  },
  {
   "code": "330000",
   "name": "浙江省",
   "ru": "Чжэцзян",
   "en": "Zhejiang",
   "children": [
    {
     "code": "330100",
     "name": "杭州市",
     "ru": "Ханчжоу",
     "en": "Hangzhou"
    },
    {
     "code": "330200",
     "name": "宁波市",
     "ru": "Нинбо",
     "en": "Ningbo"
    },
    {
     "code": "330300",
     "name": "温州市",
     "ru": "Вэньчжоу",
     "en": "Wenzhou"
    },
    {
     "code": "330400",
     "name": "嘉兴市",
     "ru": "Цзясин",
     "en": "Jiaxing"
    },
    {
     "code": "330500",
     "name": "湖州市",
     "ru": "Хучжоу",
     "en": "Huzhou"
    },
    {
     "code": "330600",
     "name": "绍兴市",
     "ru": "Шаосин",
     "en": "Shaoxing"
    },
    {
     "code": "330700",
     "name": "金华市",
     "ru": "Цзиньхуа",
     "en": "Jinhua"
    },
    {
     "code": "330800",
     "name": "衢州市",
     "ru": "Цюйчжоу",
     "en": "Quzhou"
    },
    {
     "code": "330900",
     "name": "舟山市",
     "ru": "Чжоушань",
     "en": "Zhoushan"
    },
    {
     "code": "331000",
     "name": "台州市",
     "ru": "Тайчжоу (Чжэцзян)",
     "en": "Taizhou"
    },
    {
     "code": "331100",
     "name": "丽水市",
     "ru": "Лишуй",
     "en": "Lishui"
    }
   ]
  },
  {
   "code": "340000",
   "name": "安徽省",
   "ru": "Аньхой",
   "en": "Anhui",
   "children": [
    {
     "code": "340100",
     "name": "合肥市",
     "ru": "Хэфэй",
     "en": "Hefei"
    },
    {
     "code": "340200",
     "name": "芜湖市",
     "ru": "Уху",
     "en": "Wuhu"
    },
    {
     "code": "340300",
     "name": "蚌埠市",
     "ru": "Бэнбу",
     "en": "Bengbu"
    },
    {
     "code": "340400",
     "name": "淮南市",
     "ru": "Хуайнань",
     "en": "Huainan"
    },
    {
     "code": "340500",
     "name": "马鞍山市",
     "ru": "Мааньшань",
     "en": "Ma'anshan"
    },
    {
     "code": "340600",
     "name": "淮北市",
     "ru": "Хуайбэй",
     "en": "Huaibei"
    },
    {
     "code": "340700",
     "name": "铜陵市",
     "ru": "Тунлин",
     "en": "Tongling"
    },
    {
     "code": "340800",
     "name": "安庆市",
     "ru": "Аньцин",
     "en": "Anqing"
    },
    {
     "code": "341000",
     "name": "黄山市",
     "ru": "Хуаншань",
     "en": "Huangshan"
    },
    {
     "code": "341100",
     "name": "滁州市",
     "ru": "Чучжоу",
     "en": "Chuzhou"
    },
    {
     "code": "341200",
     "name": "阜阳市",
     "ru": "Фуян",
     "en": "Fuyang"
    },
    {
     "code": "341300",
     "name": "宿州市",
     "ru": "Сучжоу (Аньхой)",
     "en": "Suzhou"
    },
    {
     "code": "341500",
     "name": "六安市",
     "ru": "Луань",
     "en": "Lu'an"
    },
    {
     "code": "341600",
     "name": "亳州市",
     "ru": "Бочжоу",
     "en": "Bozhou"
    },
    {
     "code": "341700",
     "name": "池州市",
     "ru": "Чичжоу",
     "en": "Chizhou"
    },
    {
     "code": "341800",
     "name": "宣城市",
     "ru": "Сюаньчэн",
     "en": "Xuancheng"
    }
   ]
  },
  {
   "code": "350000",
   "name": "福建省",
   "ru": "Фуцзянь",
   "en": "Fujian",
   "children": [
    {
     "code": "350100",
     "name": "福州市",
     "ru": "Фучжоу",
     "en": "Fuzhou"
    },
    {
     "code": "350200",
     "name": "厦门市",
     "ru": "Сямынь",
     "en": "Xiamen"
    },
    {
     "code": "350300",
     "name": "莆田市",
     "ru": "Путянь",
     "en": "Putian"
    },
    {
     "code": "350400",
     "name": "三明市",
     "ru": "Саньмин",
     "en": "Sanming"
    },
    {
     "code": "350500",
     "name": "泉州市",
     "ru": "Цюаньчжоу",
     "en": "Quanzhou"
    },
    {
     "code": "350600",
     "name": "漳州市",
     "ru": "Чжанчжоу",
     "en": "Zhangzhou"
    },
    {
     "code": "350700",
     "name": "南平市",
     "ru": "Наньпин",
     "en": "Nanping"
    },
    {
     "code": "350800",
     "name": "龙岩市",
     "ru": "Лунъянь",
     "en": "Longyan"
    },
    {
     "code": "350900",
     "name": "宁德市",
     "ru": "Ниндэ",
     "en": "Ningde"
    }
   ]
  },
  {
   "code": "360000",
   "name": "江西省",
   "ru": "Цзянси",
   "en": "Jiangxi",
   "children": [
    {
     "code": "360100",
     "name": "南昌市",
     "ru": "Наньчан",
     "en": "Nanchang"
    },
    {
     "code": "360200",
     "name": "景德镇市",
     "ru": "Цзиндэчжэнь",
     "en": "Jingdezhen"
    },
    {
     "code": "360300",
     "name": "萍乡市",
     "ru": "Пинсян",
     "en": "Pingxiang"
    },
    {
     "code": "360400",
     "name": "九江市",
     "ru": "Цзюцзян",
     "en": "Jiujiang"
    },
    {
     "code": "360500",
     "name": "新余市",
     "ru": "Синьюй",
     "en": "Xinyu"
    },
    {
     "code": "360600",
     "name": "鹰潭市",
     "ru": "Интань",
     "en": "Yingtan"
    },
    {
     "code": "360700",
     "name": "赣州市",
     "ru": "Ганьчжоу",
     "en": "Ganzhou"
    },
    {
     "code": "360800",
     "name": "吉安市",
     "ru": "Цзиань",
     "en": "Ji'an"
    },
    {
     "code": "360900",
     "name": "宜春市",
     "ru": "Ичунь (Цзянси)",
     "en": "Yichun"
    },
    {
     "code": "361000",
     "name": "抚州市",
     "ru": "Фучжоу (Цзянси)",
     "en": "Fuzhou"
    },
    {
     "code": "361100",
     "name": "上饶市",
     "ru": "Шанжао",
     "en": "Shangrao"
    }
   ]
  },
  {
   "code": "370000",
   "name": "山东省",
   "ru": "Шаньдун",
   "en": "Shandong",
   "children": [
    {
     "code": "370100",
     "name": "济南市",
     "ru": "Цзинань",
     "en": "Jinan"
    },
    {
     "code": "370200",
     "name": "青岛市",
     "ru": "Циндао",
     "en": "Qingdao"
    },
    {
     "code": "370300",
     "name": "淄博市",
     "ru": "Цзыбо",
     "en": "Zibo"
    },
    {
     "code": "370400",
     "name": "枣庄市",
     "ru": "Цзаочжуан",
     "en": "Zaozhuang"
    },
    {
     "code": "370500",
     "name": "东营市",
     "ru": "Дунъин",
     "en": "Dongying"
    },
    {
     "code": "370600",
     "name": "烟台市",
     "ru": "Яньтай",
     "en": "Yantai"
    },
    {
     "code": "370700",
     "name": "潍坊市",
     "ru": "Вэйфан",
     "en": "Weifang"
    },
    {
     "code": "370800",
     "name": "济宁市",
     "ru": "Цзинин",
     "en": "Jining"
    },
    {
     "code": "370900",
     "name": "泰安市",
     "ru": "Тайань",
     "en": "Tai'an"
    },
    {
     "code": "371000",
     "name": "威海市",
     "ru": "Вэйхай",
     "en": "Weihai"
    },
    {
     "code": "371100",
     "name": "日照市",
     "ru": "Жичжао",
     "en": "Rizhao"
    },
    {
     "code": "371200",
     "name": "莱芜市",
     "ru": "Лайу",
     "en": "Laiwu"
    },
    {
     "code": "371300",
     "name": "临沂市",
     "ru": "Линьи",
     "en": "Linyi"
    },
    {
     "code": "371400",
     "name": "德州市",
     "ru": "Дэчжоу",
     "en": "Dezhou"
    },
    {
     "code": "371500",
     "name": "聊城市",
     "ru": "Ляочэн",
     "en": "Liaocheng"
    },
    {
     "code": "371600",
     "name": "滨州市",
     "ru": "Биньчжоу",
     "en": "Binzhou"
    },
    {
     "code": "371700",
     "name": "菏泽市",
     "ru": "Хэцзэ",
     "en": "Heze"
    }
   ]
  },
  {
   "code": "410000",
   "name": "河南省",
   "ru": "Хэнань",
   "en": "Henan",
   "children": [
    {
     "code": "410100",
     "name": "郑州市",
     "ru": "Чжэнчжоу",
     "en": "Zhengzhou"
    },
    {
     "code": "410200",
     "name": "开封市",
     "ru": "Кайфэн",
     "en": "Kaifeng"
    },
    {
     "code": "410300",
     "name": "洛阳市",
     "ru": "Лоян",
     "en": "Luoyang"
    },
    {
     "code": "410400",
     "name": "平顶山市",
     "ru": "Пиндиншань",
     "en": "Pingdingshan"
    },
    {
     "code": "410500",
     "name": "安阳市",
     "ru": "Аньян",
     "en": "Anyang"
    },
    {
     "code": "410600",
     "name": "鹤壁市",
     "ru": "Хэби",
     "en": "Hebi"
    },
    {
     "code": "410700",
     "name": "新乡市",
     "ru": "Синьсян",
     "en": "Xinxiang"
    },
    {
     "code": "410800",
     "name": "焦作市",
     "ru": "Цзяоцзо",
     "en": "Jiaozuo"
    },
    {
     "code": "410900",
     "name": "濮阳市",
     "ru": "Пуян",
     "en": "Puyang"
    },
    {
     "code": "411000",
     "name": "许昌市",
     "ru": "Сюйчан",
     "en": "Xuchang"
    },
    {
     "code": "411100",
     "name": "漯河市",
     "ru": "Лохэ",
     "en": "Luohe"
    },
    {
     "code": "411200",
     "name": "三门峡市",
     "ru": "Саньмэнься",
     "en": "Sanmenxia"
    },
    {
     "code": "411300",
     "name": "南阳市",
     "ru": "Наньян",
     "en": "Nanyang"
    },
    {
     "code": "411400",
     "name": "商丘市",
     "ru": "Шанцю",
     "en": "Shangqiu"
    },
    {
     "code": "411500",
     "name": "信阳市",
     "ru": "Синьян",
     "en": "Xinyang"
    },
    {
     "code": "411600",
     "name": "周口市",
     "ru": "Чжоукоу",
     "en": "Zhoukou"
    },
    {
     "code": "411700",
     "name": "驻马店市",
     "ru": "Чжумадянь",
     "en": "Zhumadian"
    },
    {
     "code": "419001",
     "name": "济源市",
     "ru": "Цзиюань",
     "en": "Jiyuan"
    }
   ]
  },
  {
   "code": "420000",
   "name": "湖北省",
   "ru": "Хубэй",
   "en": "Hubei",
   "children": [
    {
     "code": "420100",
     "name": "武汉市",
     "ru": "Ухань",
     "en": "Wuhan"
    },
    {
     "code": "420200",
     "name": "黄石市",
     "ru": "Хуанши",
     "en": "Huangshi"
    },
    {
     "code": "420300",
     "name": "十堰市",
     "ru": "Шиянь",
     "en": "Shiyan"
    },
    {
     "code": "420500",
     "name": "宜昌市",
     "ru": "Ичан",
     "en": "Yichang"
    },
    {
     "code": "420600",
     "name": "襄阳市",
     "ru": "Сянъян",
     "en": "Xiangyang"
    },
    {
     "code": "420700",
     "name": "鄂州市",
     "ru": "Эчжоу",
     "en": "Ezhou"
    },
    {
     "code": "420800",
     "name": "荆门市",
     "ru": "Цзинмэнь",
     "en": "Jingmen"
    },
    {
     "code": "420900",
     "name": "孝感市",
     "ru": "Сяогань",
     "en": "Xiaogan"
    },
    {
     "code": "421000",
     "name": "荆州市",
     "ru": "Цзинчжоу",
     "en": "Jingzhou"
    },
    {
     "code": "421100",
     "name": "黄冈市",
     "ru": "Хуанган",
     "en": "Huanggang"
    },
    {
     "code": "421200",
     "name": "咸宁市",
     "ru": "Сяньнин",
     "en": "Xianning"
    },
    {
     "code": "421300",
     "name": "随州市",
     "ru": "Суйчжоу",
     "en": "Suizhou"
    },
    {
     "code": "422800",
     "name": "恩施土家族苗族自治州",
     "ru": "Эньши-Туцзя-Мяоский автономный округ",
     "en": "Enshi"
    },
    {
     "code": "429004",
     "name": "仙桃市",
     "ru": "Сяньтао",
     "en": "Xiantao"
    },
    {
     "code": "429005",
     "name": "潜江市",
     "ru": "Цяньцзян",
     "en": "Qianjiang"
    },
    {
     "code": "429006",
     "name": "天门市",
     "ru": "Тяньмэнь",
     "en": "Tianmen"
    },
    {
     "code": "429021",
     "name": "神农架林区",
     "ru": "Лесной район Шэньнунцзя",
     "en": "Shennongjia"
    }
   ]
  },
  {
   "code": "430000",
   "name": "湖南省",
   "ru": "Хунань",
   "en": "Hunan",
   "children": [
    {
     "code": "430100",
     "name": "长沙市",
     "ru": "Чанша",
     "en": "Changsha"
    },
    {
     "code": "430200",
     "name": "株洲市",
     "ru": "Чжучжоу",
     "en": "Zhuzhou"
    },
    {
     "code": "430300",
     "name": "湘潭市",
     "ru": "Сянтань",
     "en": "Xiangtan"
    },
    {
     "code": "430400",
     "name": "衡阳市",
     "ru": "Хэнъян",
     "en": "Hengyang"
    },
    {
     "code": "430500",
     "name": "邵阳市",
     "ru": "Шаоян",
     "en": "Shaoyang"
    },
    {
     "code": "430600",
     "name": "岳阳市",
     "ru": "Юэян",
     "en": "Yueyang"
    },
    {
     "code": "430700",
     "name": "常德市",
     "ru": "Чандэ",
     "en": "Changde"
    },
    {
     "code": "430800",
     "name": "张家界市",
     "ru": "Чжанцзяцзе",
     "en": "Zhangjiajie"
    },
    {
     "code": "430900",
     "name": "益阳市",
     "ru": "Иян",
     "en": "Yiyang"
    },
    {
     "code": "431000",
     "name": "郴州市",
     "ru": "Чэньчжоу",
     "en": "Chenzhou"
    },
    {
     "code": "431100",
     "name": "永州市",
     "ru": "Юнчжоу",
     "en": "Yongzhou"
    },
    {
     "code": "431200",
     "name": "怀化市",
     "ru": "Хуайхуа",
     "en": "Huaihua"
    },
    {
     "code": "431300",
     "name": "娄底市",
     "ru": "Лоуди",
     "en": "Loudi"
    },
    {
     "code": "433100",
     "name": "湘西土家族苗族自治州",
     "ru": "Сянси-Туцзя-Мяоский автономный округ",
     "en": "Xiangxi"
    }
   ]
  },
  {
   "code": "440000",
   "name": "广东省",
   "ru": "Гуандун",
   "en": "Guangdong",
   "children": [
    {
     "code": "440100",
     "name": "广州市",
     "ru": "Гуанчжоу",
     "en": "Guangzhou"
    },
    {
     "code": "440200",
     "name": "韶关市",
     "ru": "Шаогуань",
     "en": "Shaoguan"
    },
    {
     "code": "440300",
     "name": "深圳市",
     "ru": "Шэньчжэнь",
     "en": "Shenzhen"
    },
    {
     "code": "440400",
     "name": "珠海市",
     "ru": "Чжухай",
     "en": "Zhuhai"
    },
    {
     "code": "440500",
     "name": "汕头市",
     "ru": "Шаньтоу",
     "en": "Shantou"
    },
    {
     "code": "440600",
     "name": "佛山市",
     "ru": "Фошань",
     "en": "Foshan"
    },
    {
     "code": "440700",
     "name": "江门市",
     "ru": "Цзянмэнь",
     "en": "Jiangmen"
    },
    {
     "code": "440800",
     "name": "湛江市",
     "ru": "Чжаньцзян",
     "en": "Zhanjiang"
    },
    {
     "code": "440900",
     "name": "茂名市",
     "ru": "Маомин",
     "en": "Maoming"
    },
    {
     "code": "441200",
     "name": "肇庆市",
     "ru": "Чжаоцин",
     "en": "Zhaoqing"
    },
    {
     "code": "441300",
     "name": "惠州市",
     "ru": "Хуэйчжоу",
     "en": "Huizhou"
    },
    {
     "code": "441400",
     "name": "梅州市",
     "ru": "Мэйчжоу",
     "en": "Meizhou"
    },
    {
     "code": "441500",
     "name": "汕尾市",
     "ru": "Шаньвэй",
     "en": "Shanwei"
    },
    {
     "code": "441600",
     "name": "河源市",
     "ru": "Хэюань",
     "en": "Heyuan"
    },
    {
     "code": "441700",
     "name": "阳江市",
     "ru": "Янцзян",
     "en": "Yangjiang"
    },
    {
     "code": "441800",
     "name": "清远市",
     "ru": "Цинъюань",
     "en": "Qingyuan"
    },
    {
     "code": "441900",
     "name": "东莞市",
     "ru": "Дунгуань",
     "en": "Dongguan"
    },
    {
     "code": "442000",
     "name": "中山市",
     "ru": "Чжуншань",
     "en": "Zhongshan"
    },
    {
     "code": "445100",
     "name": "潮州市",
     "ru": "Чаочжоу",
     "en": "Chaozhou"
    },
    {
     "code": "445200",
     "name": "揭阳市",
     "ru": "Цзеян",
     "en": "Jieyang"
    },
    {
     "code": "445300",
     "name": "云浮市",
     "ru": "Юньфу",
     "en": "Yunfu"
    }
   ]
  },
  {
   "code": "450000",
   "name": "广西壮族自治区",
   "ru": "Гуанси-Чжуанский автономный район",
   "en": "Guangxi",
   "children": [
    {
     "code": "450100",
     "name": "南宁市",
     "ru": "Наньнин",
     "en": "Nanning"
    },
    {
     "code": "450200",
     "name": "柳州市",
     "ru": "Лючжоу",
     "en": "Liuzhou"
    },
    {
     "code": "450300",
     "name": "桂林市",
     "ru": "Гуйлинь",
     "en": "Guilin"
    },
    {
     "code": "450400",
     "name": "梧州市",
     "ru": "Учжоу",
     "en": "Wuzhou"
    },
    {
     "code": "450500",
     "name": "北海市",
     "ru": "Бэйхай",
     "en": "Beihai"
    },
    {
     "code": "450600",
     "name": "防城港市",
     "ru": "Фанчэнган",
     "en": "Fangchenggang"
    },
    {
     "code": "450700",
     "name": "钦州市",
     "ru": "Циньчжоу",
     "en": "Qinzhou"
    },
    {
     "code": "450800",
     "name": "贵港市",
     "ru": "Гуйган",
     "en": "Guigang"
    },
    {
     "code": "450900",
     "name": "玉林市",
     "ru": "Юйлинь",
     "en": "Yulin"
    },
    {
     "code": "451000",
     "name": "百色市",
     "ru": "Байсэ",
     "en": "Baise"
    },
    {
     "code": "451100",
     "name": "贺州市",
     "ru": "Хэчжоу",
     "en": "Hezhou"
    },
    {
     "code": "451200",
     "name": "河池市",
     "ru": "Хэчи",
     "en": "Hechi"
    },
    {
     "code": "451300",
     "name": "来宾市",
     "ru": "Лайбинь",
     "en": "Laibin"
    },
    {
     "code": "451400",
     "name": "崇左市",
     "ru": "Чунцзо",
     "en": "Chongzuo"
    }
   ]
  },
  {
   "code": "460000",
   "name": "海南省",
   "ru": "Хайнань",
   "en": "Hainan",
   "children": [
    {
     "code": "460100",
     "name": "海口市",
     "ru": "Хайкоу",
     "en": "Haikou"
    },
    {
     "code": "460200",
     "name": "三亚市",
     "ru": "Санья",
     "en": "Sanya"
    },
    {
     "code": "460300",
     "name": "三沙市",
     "ru": "Саньша",
     "en": "Sansha"
    },
    {
     "code": "460400",
     "name": "儋州市",
     "ru": "Даньчжоу",
     "en": "Danzhou"
    },
    {
     "code": "469001",
     "name": "五指山市",
     "ru": "Учжишань",
     "en": "Wuzhishan"
    },
    {
     "code": "469002",
     "name": "琼海市",
     "ru": "Цюнхай",
     "en": "Qionghai"
    },
    {
     "code": "469005",
     "name": "文昌市",
     "ru": "Вэньчан",
     "en": "Wenchang"
    },
    {
     "code": "469006",
     "name": "万宁市",
     "ru": "Ваньнин",
     "en": "Wanning"
    },
    {
     "code": "469007",
     "name": "东方市",
     "ru": "Дунфан",
     "en": "Dongfang"
    },
    {
     "code": "469021",
     "name": "定安县",
     "ru": "Динъань",
     "en": "Ding'an"
    },
    {
     "code": "469022",
     "name": "屯昌县",
     "ru": "Туньчан",
     "en": "Tunchang"
    },
    {
     "code": "469023",
     "name": "澄迈县",
     "ru": "Чэнмай",
     "en": "Chengmai"
    },
    {
     "code": "469024",
     "name": "临高县",
     "ru": "Линьгао",
     "en": "Lingao"
    },
    {
     "code": "469025",
     "name": "白沙黎族自治县",
     "ru": "Байша-Лиский автономный уезд",
     "en": "Baisha"
    },
    {
     "code": "469026",
     "name": "昌江黎族自治县",
     "ru": "Чанцзян-Лиский автономный уезд",
     "en": "Changjiang"
    },
    {
     "code": "469027",
     "name": "乐东黎族自治县",
     "ru": "Лэдун-Лиский автономный уезд",
     "en": "Ledong"
    },
    {
     "code": "469028",
     "name": "陵水黎族自治县",
     "ru": "Линшуй-Лиский автономный уезд",
     "en": "Lingshui"
    },
    {
     "code": "469029",
     "name": "保亭黎族苗族自治县",
     "ru": "Баотин-Ли-Мяоский автономный уезд",
     "en": "Baoting"
    },
    {
     "code": "469030",
     "name": "琼中黎族苗族自治县",
     "ru": "Цюнчжун-Ли-Мяоский автономный уезд",
     "en": "Qiongzhong"
    }
   ]
  },
  {
   "code": "500000",
   "name": "重庆市",
   "ru": "Чунцин",
   "en": "Chongqing",
   "children": []
  },
  {
   "code": "510000",
   "name": "四川省",
   "ru": "Сычуань",
   "en": "Sichuan",
   "children": [
    {
     "code": "510100",
     "name": "成都市",
     "ru": "Чэнду",
     "en": "Chengdu"
    },
    {
     "code": "510300",
     "name": "自贡市",
     "ru": "Цзыгун",
     "en": "Zigong"
    },
    {
     "code": "510400",
     "name": "攀枝花市",
     "ru": "Паньчжихуа",
     "en": "Panzhihua"
    },
    {
     "code": "510500",
     "name": "泸州市",
     "ru": "Лучжоу",
     "en": "Luzhou"
    },
    {
     "code": "510600",
     "name": "德阳市",
     "ru": "Дэян",
     "en": "Deyang"
    },
    {
     "code": "510700",
     "name": "绵阳市",
     "ru": "Мяньян",
     "en": "Mianyang"
    },
    {
     "code": "510800",
     "name": "广元市",
     "ru": "Гуанъюань",
     "en": "Guangyuan"
    },
    {
     "code": "510900",
     "name": "遂宁市",
     "ru": "Суйнин",
     "en": "Suining"
    },
    {
     "code": "511000",
     "name": "内江市",
     "ru": "Нэйцзян",
     "en": "Neijiang"
    },
    {
     "code": "511100",
     "name": "乐山市",
     "ru": "Лэшань",
     "en": "Leshan"
    },
    {
     "code": "511300",
     "name": "南充市",
     "ru": "Наньчун",
     "en": "Nanchong"
    },
    {
     "code": "511400",
     "name": "眉山市",
     "ru": "Мэйшань",
     "en": "Meishan"
    },
    {
     "code": "511500",
     "name": "宜宾市",
     "ru": "Ибинь",
     "en": "Yibin"
    },
    {
     "code": "511600",
     "name": "广安市",
     "ru": "Гуанъань",
     "en": "Guang'an"
    },
    {
     "code": "511700",
     "name": "达州市",
     "ru": "Дачжоу",
     "en": "Dazhou"
    },
    {
     "code": "511800",
     "name": "雅安市",
     "ru": "Яань",
     "en": "Ya'an"
    },
    {
     "code": "511900",
     "name": "巴中市",
     "ru": "Бачжун",
     "en": "Bazhong"
    },
    {
     "code": "512000",
     "name": "资阳市",
     "ru": "Цзыян",
     "en": "Ziyang"
    },
    {
     "code": "513200",
     "name": "阿坝藏族羌族自治州",
     "ru": "Нгава-Тибетско-Цянский автономный округ (Аба)",
     "en": "Aba (Ngawa)"
    },
    {
     "code": "513300",
     "name": "甘孜藏族自治州",
     "ru": "Гардзе-Тибетский автономный округ (Ганьцзы)",
     "en": "Garze (Ganzi)"
    },
    {
     "code": "513400",
     "name": "凉山彝族自治州",
     "ru": "Ляншань-Ийский автономный округ",
     "en": "Liangshan"
    }
   ]
  },
  {
   "code": "520000",
   "name": "贵州省",
   "ru": "Гуйчжоу",
   "en": "Guizhou",
   "children": [
    {
     "code": "520100",
     "name": "贵阳市",
     "ru": "Гуйян",
     "en": "Guiyang"
    },
    {
     "code": "520200",
     "name": "六盘水市",
     "ru": "Люпаньшуй",
     "en": "Liupanshui"
    },
    {
     "code": "520300",
     "name": "遵义市",
     "ru": "Цзуньи",
     "en": "Zunyi"
    },
    {
     "code": "520400",
     "name": "安顺市",
     "ru": "Аньшунь",
     "en": "Anshun"
    },
    {
     "code": "520500",
     "name": "毕节市",
     "ru": "Бицзе",
     "en": "Bijie"
    },
    {
     "code": "520600",
     "name": "铜仁市",
     "ru": "Тунжэнь",
     "en": "Tongren"
    },
    {
     "code": "522300",
     "name": "黔西南布依族苗族自治",
     "ru": "Цяньсинань-Буи-Мяоский автономный округ",
     "en": "Qianxinan"
    },
    {
     "code": "522600",
     "name": "黔东南苗族侗族自治州",
     "ru": "Цяньдуннань-Мяо-Дунский автономный округ",
     "en": "Qiandongnan"
    },
    {
     "code": "522700",
     "name": "黔南布依族苗族自治州",
     "ru": "Цяньнань-Буи-Мяоский автономный округ",
     "en": "Qiannan"
    }
   ]
  },
  {
   "code": "530000",
   "name": "云南省",
   "ru": "Юньнань",
   "en": "Yunnan",
   "children": [
    {
     "code": "530100",
     "name": "昆明市",
     "ru": "Куньмин",
     "en": "Kunming"
    },
    {
     "code": "530300",
     "name": "曲靖市",
     "ru": "Цюйцзин",
     "en": "Qujing"
    },
    {
     "code": "530400",
     "name": "玉溪市",
     "ru": "Юйси",
     "en": "Yuxi"
    },
    {
     "code": "530500",
     "name": "保山市",
     "ru": "Баошань",
     "en": "Baoshan"
    },
    {
     "code": "530600",
     "name": "昭通市",
     "ru": "Чжаотун",
     "en": "Zhaotong"
    },
    {
     "code": "530700",
     "name": "丽江市",
     "ru": "Лицзян",
     "en": "Lijiang"
    },
    {
     "code": "530800",
     "name": "普洱市",
     "ru": "Пуэр",
     "en": "Pu'er"
    },
    {
     "code": "530900",
     "name": "临沧市",
     "ru": "Линьцан",
     "en": "Lincang"
    },
    {
     "code": "532300",
     "name": "楚雄彝族自治州",
     "ru": "Чусюн-Ийский автономный округ",
     "en": "Chuxiong"
    },
    {
     "code": "532500",
     "name": "红河哈尼族彝族自治州",
     "ru": "Хунхэ-Хани-Ийский автономный округ",
     "en": "Honghe"
    },
    {
     "code": "532600",
     "name": "文山壮族苗族自治州",
     "ru": "Вэньшань-Чжуан-Мяоский автономный округ",
     "en": "Wenshan"
    },
    {
     "code": "532800",
     "name": "西双版纳傣族自治州",
     "ru": "Сишуанбаньна-Дайский автономный округ",
     "en": "Xishuangbanna"
    },
    {
     "code": "532900",
     "name": "大理白族自治州",
     "ru": "Дали-Байский автономный округ",
     "en": "Dali"
    },
    {
     "code": "533100",
     "name": "德宏傣族景颇族自治州",
     "ru": "Дэхун-Дай-Цзинпоский автономный округ",
     "en": "Dehong"
    },
    {
     "code": "533300",
     "name": "怒江傈僳族自治州",
     "ru": "Нуцзян-Лисуский автономный округ",
     "en": "Nujiang"
    },
    {
     "code": "533400",
     "name": "迪庆藏族自治州",
     "ru": "Дицин-Тибетский автономный округ",
     "en": "Diqing"
    }
   ]
  },
  {
   "code": "540000",
   "name": "西藏自治区",
   "ru": "Тибетский автономный район (Сицзан)",
   "en": "Tibet (Xizang)",
   "children": [
    {
     "code": "540100",
     "name": "拉萨市",
     "ru": "Лхаса",
     "en": "Lhasa"
    },
    {
     "code": "540200",
     "name": "日喀则市",
     "ru": "Шигадзе",
     "en": "Shigatse (Rikaze)"
    },
    {
     "code": "540300",
     "name": "昌都市",
     "ru": "Чамдо",
     "en": "Chamdo (Qamdo)"
    },
    {
     "code": "540400",
     "name": "林芝市",
     "ru": "Ньингчи",
     "en": "Nyingchi"
    },
    {
     "code": "540500",
     "name": "山南市",
     "ru": "Шаньнань",
     "en": "Shannan"
    },
    {
     "code": "540600",
     "name": "那曲市",
     "ru": "Нагчу",
     "en": "Nagqu"
    },
    {
     "code": "542500",
     "name": "阿里地区",
     "ru": "Округ Нгари",
     "en": "Ngari"
    }
   ]
  },
  {
   "code": "610000",
   "name": "陕西省",
   "ru": "Шэньси",
   "en": "Shaanxi",
   "children": [
    {
     "code": "610100",
     "name": "西安市",
     "ru": "Сиань",
     "en": "Xi'an"
    },
    {
     "code": "610200",
     "name": "铜川市",
     "ru": "Тунчуань",
     "en": "Tongchuan"
    },
    {
     "code": "610300",
     "name": "宝鸡市",
     "ru": "Баоцзи",
     "en": "Baoji"
    },
    {
     "code": "610400",
     "name": "咸阳市",
     "ru": "Сяньян",
     "en": "Xianyang"
    },
    {
     "code": "610500",
     "name": "渭南市",
     "ru": "Вэйнань",
     "en": "Weinan"
    },
    {
     "code": "610600",
     "name": "延安市",
     "ru": "Яньань",
     "en": "Yan'an"
    },
    {
     "code": "610700",
     "name": "汉中市",
     "ru": "Ханьчжун",
     "en": "Hanzhong"
    },
    {
     "code": "610800",
     "name": "榆林市",
     "ru": "Юйлинь (Шэньси)",
     "en": "Yulin"
    },
    {
     "code": "610900",
     "name": "安康市",
     "ru": "Анькан",
     "en": "Ankang"
    },
    {
     "code": "611000",
     "name": "商洛市",
     "ru": "Шанло",
     "en": "Shangluo"
    }
   ]
  },
  {
   "code": "620000",
   "name": "甘肃省",
   "ru": "Ганьсу",
   "en": "Gansu",
   "children": [
    {
     "code": "620100",
     "name": "兰州市",
     "ru": "Ланьчжоу",
     "en": "Lanzhou"
    },
    {
     "code": "620200",
     "name": "嘉峪关市",
     "ru": "Цзяюйгуань",
     "en": "Jiayuguan"
    },
    {
     "code": "620300",
     "name": "金昌市",
     "ru": "Цзиньчан",
     "en": "Jinchang"
    },
    {
     "code": "620400",
     "name": "白银市",
     "ru": "Байинь",
     "en": "Baiyin"
    },
    {
     "code": "620500",
     "name": "天水市",
     "ru": "Тяньшуй",
     "en": "Tianshui"
    },
    {
     "code": "620600",
     "name": "武威市",
     "ru": "Увэй",
     "en": "Wuwei"
    },
    {
     "code": "620700",
     "name": "张掖市",
     "ru": "Чжанъе",
     "en": "Zhangye"
    },
    {
     "code": "620800",
     "name": "平凉市",
     "ru": "Пинлян",
     "en": "Pingliang"
    },
    {
     "code": "620900",
     "name": "酒泉市",
     "ru": "Цзюцюань",
     "en": "Jiuquan"
    },
    {
     "code": "621000",
     "name": "庆阳市",
     "ru": "Цинъян",
     "en": "Qingyang"
    },
    {
     "code": "621100",
     "name": "定西市",
     "ru": "Динси",
     "en": "Dingxi"
    },
    {
     "code": "621200",
     "name": "陇南市",
     "ru": "Луннань",
     "en": "Longnan"
    },
    {
     "code": "622900",
     "name": "临夏回族自治州",
     "ru": "Линься-Хуэйский автономный округ",
     "en": "Linxia"
    },
    {
     "code": "623000",
     "name": "甘南藏族自治州",
     "ru": "Ганьнань-Тибетский автономный округ",
     "en": "Gannan"
    }
   ]
  },
  {
   "code": "630000",
   "name": "青海省",
   "ru": "Цинхай",
   "en": "Qinghai",
   "children": [
    {
     "code": "630100",
     "name": "西宁市",
     "ru": "Синин",
     "en": "Xining"
    },
    {
     "code": "630200",
     "name": "海东市",
     "ru": "Хайдун",
     "en": "Haidong"
    },
    {
     "code": "632200",
     "name": "海北藏族自治州",
     "ru": "Хайбэй-Тибетский автономный округ",
     "en": "Haibei"
    },
    {
     "code": "632300",
     "name": "黄南藏族自治州",
     "ru": "Хуаннань-Тибетский автономный округ",
     "en": "Huangnan"
    },
    {
     "code": "632500",
     "name": "海南藏族自治州",
     "ru": "Хайнань-Тибетский автономный округ",
     "en": "Hainan"
    },
    {
     "code": "632600",
     "name": "果洛藏族自治州",
     "ru": "Голог-Тибетский автономный округ",
     "en": "Golog (Guoluo)"
    },
    {
     "code": "632700",
     "name": "玉树藏族自治州",
     "ru": "Юйшу-Тибетский автономный округ",
     "en": "Yushu"
    },
    {
     "code": "632800",
     "name": "海西蒙古族藏族自治州",
     "ru": "Хайси-Монголо-Тибетский автономный округ",
     "en": "Haixi"
    }
   ]
  },
  {
   "code": "640000",
   "name": "宁夏回族自治区",
   "ru": "Нинся-Хуэйский автономный район",
   "en": "Ningxia",
   "children": [
    {
     "code": "640100",
     "name": "银川市",
     "ru": "Иньчуань",
     "en": "Yinchuan"
    },
    {
     "code": "640200",
     "name": "石嘴山市",
     "ru": "Шицзуйшань",
     "en": "Shizuishan"
    },
    {
     "code": "640300",
     "name": "吴忠市",
     "ru": "Учжун",
     "en": "Wuzhong"
    },
    {
     "code": "640400",
     "name": "固原市",
     "ru": "Гуюань",
     "en": "Guyuan"
    },
    {
     "code": "640500",
     "name": "中卫市",
     "ru": "Чжунвэй",
     "en": "Zhongwei"
    }
   ]
  },
  {
   "code": "650000",
   "name": "新疆维吾尔自治区",
   "ru": "Синьцзян-Уйгурский автономный район",
   "en": "Xinjiang",
   "children": [
    {
     "code": "650100",
     "name": "乌鲁木齐市",
     "ru": "Урумчи",
     "en": "Urumqi"
    },
    {
     "code": "650200",
     "name": "克拉玛依市",
     "ru": "Карамай",
     "en": "Karamay"
    },
    {
     "code": "650400",
     "name": "吐鲁番市",
     "ru": "Турфан",
     "en": "Turpan"
    },
    {
     "code": "650500",
     "name": "哈密市",
     "ru": "Хами",
     "en": "Hami"
    },
    {
     "code": "652300",
     "name": "昌吉回族自治州",
     "ru": "Чанцзи-Хуэйский автономный округ",
     "en": "Changji"
    },
    {
     "code": "652700",
     "name": "博尔塔拉蒙古自治州",
     "ru": "Боро-Тала-Монгольский автономный округ",
     "en": "Bortala"
    },
    {
     "code": "652800",
     "name": "巴音郭楞蒙古自治州",
     "ru": "Баянгол-Монгольский автономный округ",
     "en": "Bayingolin"
    },
    {
     "code": "652900",
     "name": "阿克苏地区",
     "ru": "Округ Аксу",
     "en": "Aksu"
    },
    {
     "code": "653000",
     "name": "克孜勒苏柯尔克孜自治",
     "ru": "Кызылсу-Киргизский автономный округ",
     "en": "Kizilsu"
    },
    {
     "code": "653100",
     "name": "喀什地区",
     "ru": "Округ Кашгар",
     "en": "Kashgar"
    },
    {
     "code": "653200",
     "name": "和田地区",
     "ru": "Округ Хотан",
     "en": "Hotan"
    },
    {
     "code": "654000",
     "name": "伊犁哈萨克自治州",
     "ru": "Или-Казахский автономный округ",
     "en": "Ili"
    },
    {
     "code": "654200",
     "name": "塔城地区",
     "ru": "Округ Тачэн",
     "en": "Tacheng"
    },
    {
     "code": "654300",
     "name": "阿勒泰地区",
     "ru": "Округ Алтай",
     "en": "Altay"
    },
    {
     "code": "659001",
     "name": "石河子市",
     "ru": "Шихэцзы",
     "en": "Shihezi"
    },
    {
     "code": "659002",
     "name": "阿拉尔市",
     "ru": "Арал",
     "en": "Aral"
    },
    {
     "code": "659003",
     "name": "图木舒克市",
     "ru": "Тумшук",
     "en": "Tumxuk"
    },
    {
     "code": "659004",
     "name": "五家渠市",
     "ru": "Уцзяцюй",
     "en": "Wujiaqu"
    },
    {
     "code": "659006",
     "name": "铁门关市",
     "ru": "Темэньгуань",
     "en": "Tiemenguan"
    },
    {
     "code": "659005",
     "name": "北屯市",
     "ru": "Бэйтунь",
     "en": "Beitun"
    },
    {
     "code": "659007",
     "name": "双河市",
     "ru": "Шуанхэ",
     "en": "Shuanghe"
    },
    {
     "code": "659008",
     "name": "可克达拉市",
     "ru": "Кокдала",
     "en": "Kokdala"
    },
    {
     "code": "659009",
     "name": "昆玉市",
     "ru": "Куньюй",
     "en": "Kunyu"
    },
    {
     "code": "659010",
     "name": "胡杨河市",
     "ru": "Хуянхэ",
     "en": "Huyanghe"
    },
    {
     "code": "659011",
     "name": "新星市",
     "ru": "Синьсин",
     "en": "Xinxing"
    },
    {
     "code": "659012",
     "name": "白杨市",
     "ru": "Байян",
     "en": "Baiyang"
    },
    {
     "code": "659099",
     "name": "第十二师",
     "ru": "12-я дивизия Синьцзянского корпуса",
     "en": "12th Division (XPCC)"
    }
   ]
  }
 ],
 "ports": [
 {
  "value": "406",
  "text": "图们",
  "ru": "Тумэнь",
  "enText": "Tumen",
  "city": "222400",
  "types": [
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "407",
  "text": "开山屯",
  "ru": "Кайшаньтунь",
  "enText": "Kaishantun",
  "city": "222400",
  "types": [
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "408",
  "text": "三合",
  "ru": "Саньхэ",
  "enText": "Sanhe",
  "city": "222400",
  "types": [
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "409",
  "text": "南坪",
  "ru": "Наньпин",
  "enText": "Nanping",
  "city": "222400",
  "types": [
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "438",
  "text": "珲春",
  "ru": "Хуньчунь",
  "enText": "Hunchun",
  "city": "222400",
  "types": [
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "495",
  "text": "沙坨子",
  "ru": "Шатоцзы",
  "enText": "Shatuozi",
  "city": "222400",
  "types": [
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "496",
  "text": "古城里",
  "ru": "Гучэнли",
  "enText": "Guchengli",
  "city": "222400",
  "types": [
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "487",
  "text": "圈河",
  "ru": "Цюаньхэ",
  "enText": "Quanhe",
  "city": "222400",
  "types": [
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "411",
  "text": "绥芬河",
  "ru": "Суйфэньхэ",
  "enText": "Suifenhe",
  "city": "231000",
  "types": [
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "436",
  "text": "东宁",
  "ru": "Дуннин",
  "enText": "Dongning",
  "city": "231000",
  "types": [
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "432",
  "text": "虎林",
  "ru": "Хулинь",
  "enText": "Hulin",
  "city": "230300",
  "types": [
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "433",
  "text": "密山",
  "ru": "Мишань",
  "enText": "Mishan",
  "city": "230300",
  "types": [
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "430",
  "text": "饶河",
  "ru": "Жаохэ",
  "enText": "Raohe",
  "city": "230500",
  "types": [
   "1",
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "450",
  "text": "萝北",
  "ru": "Лобэй",
  "enText": "Luobei",
  "city": "230400",
  "types": [
   "1",
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "317",
  "text": "绥滨港",
  "ru": "Суйбинь",
  "enText": "Suibin Port",
  "city": "230400",
  "types": [
   "1"
  ]
 },
 {
  "value": "410",
  "text": "同江",
  "ru": "Тунцзян",
  "enText": "Tongjiang",
  "city": "230800",
  "types": [
   "1",
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "434",
  "text": "抚远",
  "ru": "Фуюань",
  "enText": "Fuyuan",
  "city": "230800",
  "types": [
   "1",
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "254",
  "text": "佳木斯",
  "ru": "Цзямусы",
  "enText": "Jiamusi",
  "city": "230800",
  "types": [
   "1"
  ]
 },
 {
  "value": "255",
  "text": "富锦",
  "ru": "Фуцзинь",
  "enText": "Fujin",
  "city": "230800",
  "types": [
   "1"
  ]
 },
 {
  "value": "314",
  "text": "桦川港",
  "ru": "Хуачуань",
  "enText": "Huachuan Port",
  "city": "230800",
  "types": [
   "1"
  ]
 },
 {
  "value": "412",
  "text": "黑河",
  "ru": "Хэйхэ",
  "enText": "Heihe",
  "city": "231100",
  "types": [
   "1",
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "437",
  "text": "逊克",
  "ru": "Сюнькэ",
  "enText": "Xunke",
  "city": "231100",
  "types": [
   "1",
   "3",
   "4",
   "5",
   "9"
  ]
 },
 {
  "value": "300",
  "text": "孙吴",
  "ru": "Суньу",
  "enText": "Sunwu",
  "city": "231100",
  "types": [
   "1",
   "3",
   "4",
   "5",
   "9"
  ]
 }
]
};

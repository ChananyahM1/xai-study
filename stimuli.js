// 36 test photos (6 per category) x 6 methods at 95% hidden, 4 unmasked attention checks, 2 practice photos (80% hidden).
window.STIMULI = {
 "test": [
  {
   "id": "lakeland_terrier",
   "wnid": "n02095570",
   "cls": "Lakeland_terrier",
   "cat": "dog"
  },
  {
   "id": "staffordshire_bullterrier",
   "wnid": "n02093256",
   "cls": "Staffordshire_bullterrier",
   "cat": "dog"
  },
  {
   "id": "giant_schnauzer",
   "wnid": "n02097130",
   "cls": "giant_schnauzer",
   "cat": "dog"
  },
  {
   "id": "soft_coated_wheaten_terrier",
   "wnid": "n02098105",
   "cls": "soft-coated_wheaten_terrier",
   "cat": "dog"
  },
  {
   "id": "pekinese",
   "wnid": "n02086079",
   "cls": "Pekinese",
   "cat": "dog"
  },
  {
   "id": "tibetan_terrier",
   "wnid": "n02097474",
   "cls": "Tibetan_terrier",
   "cat": "dog"
  },
  {
   "id": "limpkin",
   "wnid": "n02013706",
   "cls": "limpkin",
   "cat": "bird"
  },
  {
   "id": "hornbill",
   "wnid": "n01829413",
   "cls": "hornbill",
   "cat": "bird"
  },
  {
   "id": "american_egret",
   "wnid": "n02009912",
   "cls": "American_egret",
   "cat": "bird"
  },
  {
   "id": "black_swan",
   "wnid": "n01860187",
   "cls": "black_swan",
   "cat": "bird"
  },
  {
   "id": "dowitcher",
   "wnid": "n02033041",
   "cls": "dowitcher",
   "cat": "bird"
  },
  {
   "id": "hummingbird",
   "wnid": "n01833805",
   "cls": "hummingbird",
   "cat": "bird"
  },
  {
   "id": "marmoset",
   "wnid": "n02490219",
   "cls": "marmoset",
   "cat": "monkey"
  },
  {
   "id": "chimpanzee",
   "wnid": "n02481823",
   "cls": "chimpanzee",
   "cat": "monkey"
  },
  {
   "id": "siamang",
   "wnid": "n02483708",
   "cls": "siamang",
   "cat": "monkey"
  },
  {
   "id": "patas",
   "wnid": "n02486261",
   "cls": "patas",
   "cat": "monkey"
  },
  {
   "id": "orangutan",
   "wnid": "n02480495",
   "cls": "orangutan",
   "cat": "monkey"
  },
  {
   "id": "howler_monkey",
   "wnid": "n02492660",
   "cls": "howler_monkey",
   "cat": "monkey"
  },
  {
   "id": "leafhopper",
   "wnid": "n02259212",
   "cls": "leafhopper",
   "cat": "insect"
  },
  {
   "id": "dung_beetle",
   "wnid": "n02172182",
   "cls": "dung_beetle",
   "cat": "insect"
  },
  {
   "id": "walking_stick",
   "wnid": "n02231487",
   "cls": "walking_stick",
   "cat": "insect"
  },
  {
   "id": "cabbage_butterfly",
   "wnid": "n02280649",
   "cls": "cabbage_butterfly",
   "cat": "insect"
  },
  {
   "id": "cockroach",
   "wnid": "n02233338",
   "cls": "cockroach",
   "cat": "insect"
  },
  {
   "id": "cricket",
   "wnid": "n02229544",
   "cls": "cricket",
   "cat": "insect"
  },
  {
   "id": "racer",
   "wnid": "n04037443",
   "cls": "racer",
   "cat": "car"
  },
  {
   "id": "sports_car",
   "wnid": "n04285008",
   "cls": "sports_car",
   "cat": "car"
  },
  {
   "id": "jeep",
   "wnid": "n03594945",
   "cls": "jeep",
   "cat": "car"
  },
  {
   "id": "convertible",
   "wnid": "n03100240",
   "cls": "convertible",
   "cat": "car"
  },
  {
   "id": "beach_wagon",
   "wnid": "n02814533",
   "cls": "beach_wagon",
   "cat": "car"
  },
  {
   "id": "cab",
   "wnid": "n02930766",
   "cls": "cab",
   "cat": "car"
  },
  {
   "id": "liner",
   "wnid": "n03673027",
   "cls": "liner",
   "cat": "boat"
  },
  {
   "id": "pirate",
   "wnid": "n03947888",
   "cls": "pirate",
   "cat": "boat"
  },
  {
   "id": "gondola",
   "wnid": "n03447447",
   "cls": "gondola",
   "cat": "boat"
  },
  {
   "id": "fireboat",
   "wnid": "n03344393",
   "cls": "fireboat",
   "cat": "boat"
  },
  {
   "id": "yawl",
   "wnid": "n04612504",
   "cls": "yawl",
   "cat": "boat"
  },
  {
   "id": "container_ship",
   "wnid": "n03095699",
   "cls": "container_ship",
   "cat": "boat"
  }
 ],
 "attention": [
  {
   "id": "keeshond",
   "wnid": "n02112350",
   "cls": "keeshond",
   "cat": "dog"
  },
  {
   "id": "white_stork",
   "wnid": "n02002556",
   "cls": "white_stork",
   "cat": "bird"
  },
  {
   "id": "capuchin",
   "wnid": "n02492035",
   "cls": "capuchin",
   "cat": "monkey"
  },
  {
   "id": "monarch",
   "wnid": "n02279972",
   "cls": "monarch",
   "cat": "insect"
  }
 ],
 "practice": [
  {
   "id": "minivan",
   "wnid": "n03770679",
   "cls": "minivan",
   "cat": "car",
   "cond": "practice80"
  },
  {
   "id": "speedboat",
   "wnid": "n04273569",
   "cls": "speedboat",
   "cat": "boat",
   "cond": "practice80"
  }
 ]
};

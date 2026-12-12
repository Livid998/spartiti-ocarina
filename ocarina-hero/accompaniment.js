"use strict";

const OcarinaHeroAccompaniment = (({ tempoTimeline }, ensembleScores, concertScores, performances, harmonicScores) => {
  // Parti inferiori delle edizioni Mutopia di pubblico dominio (108, 931
  // e 528). Attacco e durata sono in tick, seguiti dalle altezze MIDI.
  const writtenParts = {
    "marcia-turca:0": [
      [384, 192, 57], [576, 192, 60, 52], [768, 192, 60, 52], [960, 192, 60, 52], [1152, 192, 57],
      [1344, 192, 60, 52], [1536, 192, 60, 52], [1728, 192, 60, 52], [1920, 192, 57], [2112, 192, 60, 52],
      [2304, 192, 57], [2496, 192, 60, 52], [2688, 192, 57], [2880, 192, 60, 52], [3072, 192, 60, 52],
      [3264, 192, 60, 52], [3456, 192, 52], [3648, 192, 59, 52], [3840, 192, 59, 52], [4032, 192, 59, 52],
      [4224, 192, 52], [4416, 192, 59, 52], [4608, 192, 59, 52], [4800, 192, 59, 52], [4992, 192, 52],
      [5184, 192, 59, 52], [5376, 192, 47], [5568, 192, 59], [5760, 384, 52], [6528, 192, 48],
      [6720, 192, 60], [6912, 192, 52], [7104, 192, 52], [7296, 384, 55], [8064, 192, 48],
      [8256, 192, 60], [8448, 192, 52], [8640, 192, 52], [8832, 384, 55], [9600, 192, 45],
      [9792, 192, 57], [9984, 192, 48], [10176, 192, 60], [10368, 384, 52], [11136, 192, 45],
      [11328, 192, 57], [11520, 192, 48], [11712, 192, 60], [11904, 384, 52], [12672, 192, 57],
      [12864, 192, 60, 52], [13056, 192, 60, 52], [13248, 192, 60, 52], [13440, 192, 57], [13632, 192, 60, 52],
      [13824, 192, 60, 52], [14016, 192, 60, 52], [14208, 192, 57], [14400, 192, 60, 52], [14592, 192, 57],
      [14784, 192, 60, 52], [14976, 192, 53], [15168, 192, 57, 51], [15360, 192, 57, 51], [15552, 192, 57, 51],
      [15744, 192, 52], [15936, 192, 57, 52], [16128, 192, 50], [16320, 192, 53, 59], [16512, 192, 48],
      [16704, 192, 52, 57], [16896, 192, 50], [17088, 192, 53, 59], [17280, 192, 52, 57], [17472, 192, 52, 57],
      [17664, 192, 52, 56], [17856, 192, 52, 56], [18048, 351, 45], [18783, 10, 45], [18794, 10, 49],
      [18805, 10, 52], [18816, 192, 57], [19008, 192, 57], [19200, 192, 57], [19392, 159, 57],
      [19551, 10, 45], [19562, 10, 49], [19573, 10, 52], [19584, 192, 57], [19776, 192, 57],
      [19968, 192, 57], [20160, 159, 57], [20319, 10, 50], [20330, 10, 54], [20341, 10, 45],
      [20352, 192, 50], [20544, 159, 50], [20703, 10, 51], [20714, 10, 54], [20725, 10, 45],
      [20736, 192, 51], [20928, 159, 51], [21087, 10, 52], [21098, 10, 44], [21109, 10, 47],
      [21120, 192, 52], [21312, 192, 52], [21504, 192, 52], [21696, 159, 52], [21855, 10, 45],
      [21866, 10, 49], [21877, 10, 52], [21888, 192, 57], [22080, 192, 57], [22272, 192, 57],
      [22464, 159, 57], [22623, 10, 45], [22634, 10, 49], [22645, 10, 52], [22656, 192, 57],
      [22848, 192, 57], [23040, 192, 57], [23232, 159, 57], [23391, 10, 50], [23402, 10, 54],
      [23413, 10, 45], [23424, 192, 50], [23616, 159, 50], [23775, 10, 52], [23786, 10, 44],
      [23797, 10, 47], [23808, 192, 52], [24000, 192, 52], [24192, 384, 45], [24960, 192, 54],
      [25152, 192, 57, 61], [25344, 192, 57, 61], [25536, 192, 57, 61], [25728, 192, 56], [25920, 192, 59, 61],
      [26112, 192, 59, 61], [26304, 192, 59, 61], [26496, 192, 54], [26688, 192, 57, 61], [26880, 192, 57, 61],
      [27072, 192, 57, 61], [27264, 192, 53], [27456, 192, 56, 61], [27648, 192, 56, 61], [27840, 192, 56, 61],
      [28032, 192, 54], [28224, 192, 57, 61], [28416, 192, 57, 61], [28608, 192, 57, 61], [28800, 192, 56],
      [28992, 192, 61, 52], [29184, 192, 61, 52], [29376, 192, 61, 52], [29568, 192, 56], [29760, 192, 51, 54],
      [29952, 192, 51, 54], [30144, 192, 51, 54], [30336, 384, 61, 52], [31104, 192, 57], [31296, 192, 61, 52],
      [31488, 192, 61, 52], [31680, 192, 61, 52], [31872, 192, 59], [32064, 192, 62, 52], [32256, 192, 56],
      [32448, 192, 62, 52], [32640, 192, 57], [32832, 192, 61, 52], [33024, 192, 61, 52], [33216, 192, 61, 52],
      [33408, 192, 52], [33600, 192, 56, 62], [33792, 192, 56, 62], [33984, 192, 56, 62], [34176, 192, 57],
      [34368, 192, 61, 52], [34560, 192, 61, 52], [34752, 192, 61, 52], [34944, 192, 59], [35136, 192, 62, 52],
      [35328, 192, 56], [35520, 192, 62, 52], [35712, 192, 57], [35904, 192, 54], [36096, 192, 50],
      [36288, 192, 52], [36480, 192, 45], [36672, 192, 57], [37248, 192, 54], [37440, 192, 57, 61],
      [37632, 192, 57, 61], [37824, 192, 57, 61], [38016, 192, 56], [38208, 192, 59, 61], [38400, 192, 59, 61],
      [38592, 192, 59, 61], [38784, 192, 54], [38976, 192, 57, 61], [39168, 192, 57, 61], [39360, 192, 57, 61],
      [39552, 192, 49], [39744, 192, 56, 61], [39936, 192, 55, 61], [40128, 192, 54, 61], [40320, 192, 47],
      [40512, 192, 54, 59], [40704, 192, 54, 59], [40896, 192, 54, 59], [41088, 192, 47], [41280, 192, 56, 59],
      [41472, 192, 56, 59], [41664, 192, 56, 59], [41856, 192, 49], [42048, 192, 54, 57], [42240, 192, 49],
      [42432, 192, 56, 59], [42624, 351, 54, 57], [43359, 10, 45], [43370, 10, 49], [43381, 10, 52],
      [43392, 192, 57], [43584, 192, 57], [43776, 192, 57], [43968, 159, 57], [44127, 10, 45],
      [44138, 10, 49], [44149, 10, 52], [44160, 192, 57], [44352, 192, 57], [44544, 192, 57],
      [44736, 159, 57], [44895, 10, 50], [44906, 10, 54], [44917, 10, 45], [44928, 192, 50],
      [45120, 159, 50], [45279, 10, 51], [45290, 10, 54], [45301, 10, 45], [45312, 192, 51],
      [45504, 159, 51], [45663, 10, 52], [45674, 10, 44], [45685, 10, 47], [45696, 192, 52],
      [45888, 192, 52], [46080, 192, 52], [46272, 159, 52], [46431, 10, 45], [46442, 10, 49],
      [46453, 10, 52], [46464, 192, 57], [46656, 192, 57], [46848, 192, 57], [47040, 159, 57],
      [47199, 10, 45], [47210, 10, 49], [47221, 10, 52], [47232, 192, 57], [47424, 192, 57],
      [47616, 192, 57], [47808, 159, 57], [47967, 10, 50], [47978, 10, 54], [47989, 10, 45],
      [48000, 192, 50], [48192, 159, 50], [48351, 10, 52], [48362, 10, 44], [48373, 10, 47],
      [48384, 192, 52], [48576, 192, 52], [48768, 384, 45], [49536, 192, 57], [49728, 192, 60, 52],
      [49920, 192, 60, 52], [50112, 192, 60, 52], [50304, 192, 57], [50496, 192, 60, 52], [50688, 192, 60, 52],
      [50880, 192, 60, 52], [51072, 192, 57], [51264, 192, 60, 52], [51456, 192, 57], [51648, 192, 60, 52],
      [51840, 192, 57], [52032, 192, 60, 52], [52224, 192, 60, 52], [52416, 192, 60, 52], [52608, 192, 52],
      [52800, 192, 59, 52], [52992, 192, 59, 52], [53184, 192, 59, 52], [53376, 192, 52], [53568, 192, 59, 52],
      [53760, 192, 59, 52], [53952, 192, 59, 52], [54144, 192, 52], [54336, 192, 59, 52], [54528, 192, 47],
      [54720, 192, 59], [54912, 384, 52], [55680, 192, 48], [55872, 192, 60], [56064, 192, 52],
      [56256, 192, 52], [56448, 384, 55], [57216, 192, 48], [57408, 192, 60], [57600, 192, 52],
      [57792, 192, 52], [57984, 384, 55], [58752, 192, 45], [58944, 192, 57], [59136, 192, 48],
      [59328, 192, 60], [59520, 384, 52], [60288, 192, 45], [60480, 192, 57], [60672, 192, 48],
      [60864, 192, 60], [61056, 384, 52], [61824, 192, 57], [62016, 192, 60, 52], [62208, 192, 60, 52],
      [62400, 192, 60, 52], [62592, 192, 57], [62784, 192, 60, 52], [62976, 192, 60, 52], [63168, 192, 60, 52],
      [63360, 192, 57], [63552, 192, 60, 52], [63744, 192, 57], [63936, 192, 60, 52], [64128, 192, 53],
      [64320, 192, 57, 51], [64512, 192, 57, 51], [64704, 192, 57, 51], [64896, 192, 52], [65088, 192, 57, 52],
      [65280, 192, 50], [65472, 192, 53, 59], [65664, 192, 48], [65856, 192, 52, 57], [66048, 192, 50],
      [66240, 192, 53, 59], [66432, 192, 52, 57], [66624, 192, 52, 57], [66816, 192, 52, 56], [67008, 192, 52, 56],
      [67200, 351, 45], [67935, 10, 45], [67946, 10, 49], [67957, 10, 52], [67968, 192, 57],
      [68160, 192, 57], [68352, 192, 57], [68544, 159, 57], [68703, 10, 45], [68714, 10, 49],
      [68725, 10, 52], [68736, 192, 57], [68928, 192, 57], [69120, 192, 57], [69312, 159, 57],
      [69471, 10, 50], [69482, 10, 54], [69493, 10, 45], [69504, 192, 50], [69696, 159, 50],
      [69855, 10, 51], [69866, 10, 54], [69877, 10, 45], [69888, 192, 51], [70080, 159, 51],
      [70239, 10, 52], [70250, 10, 44], [70261, 10, 47], [70272, 192, 52], [70464, 192, 52],
      [70656, 192, 52], [70848, 159, 52], [71007, 10, 45], [71018, 10, 49], [71029, 10, 52],
      [71040, 192, 57], [71232, 192, 57], [71424, 192, 57], [71616, 159, 57], [71775, 10, 45],
      [71786, 10, 49], [71797, 10, 52], [71808, 192, 57], [72000, 192, 57], [72192, 192, 57],
      [72384, 159, 57], [72543, 10, 50], [72554, 10, 54], [72565, 10, 45], [72576, 192, 50],
      [72768, 159, 50], [72927, 10, 52], [72938, 10, 44], [72949, 10, 47], [72960, 192, 52],
      [73152, 192, 52], [73344, 351, 45], [73695, 10, 45], [73706, 10, 49], [73717, 10, 52],
      [73728, 192, 57], [73920, 192, 57], [74112, 192, 57], [74304, 159, 57], [74463, 10, 45],
      [74474, 10, 49], [74485, 10, 52], [74496, 192, 57], [74688, 192, 57], [74880, 192, 57],
      [75072, 159, 57], [75231, 10, 45], [75242, 10, 49], [75253, 10, 52], [75264, 192, 57],
      [75456, 192, 57], [75648, 192, 57], [75840, 159, 57], [75999, 10, 45], [76010, 10, 49],
      [76021, 10, 52], [76032, 192, 57], [76224, 192, 57], [76416, 192, 57], [76608, 159, 57],
      [76767, 10, 50], [76778, 10, 54], [76789, 10, 45], [76800, 192, 50], [76992, 192, 50],
      [77184, 192, 50], [77376, 159, 50], [77535, 10, 45], [77546, 10, 49], [77557, 10, 52],
      [77568, 192, 57], [77760, 192, 57], [77952, 192, 57], [78144, 159, 57], [78303, 10, 52],
      [78314, 10, 44], [78325, 10, 47], [78336, 192, 52], [78528, 192, 52], [78720, 192, 52],
      [78912, 159, 52], [79071, 10, 45], [79082, 10, 49], [79093, 10, 52], [79104, 192, 57],
      [79296, 192, 57], [79488, 192, 57], [79680, 159, 57], [79839, 10, 45], [79850, 10, 49],
      [79861, 10, 52], [79872, 192, 57], [80064, 192, 57], [80256, 192, 57], [80448, 159, 57],
      [80607, 10, 45], [80618, 10, 49], [80629, 10, 52], [80640, 192, 57], [80832, 192, 57],
      [81024, 192, 57], [81216, 159, 57], [81375, 10, 50], [81386, 10, 54], [81397, 10, 45],
      [81408, 192, 50], [81600, 192, 50], [81792, 192, 50], [81984, 159, 50], [82143, 10, 45],
      [82154, 10, 49], [82165, 10, 52], [82176, 192, 57], [82368, 192, 57], [82560, 192, 57],
      [82752, 159, 57], [82911, 10, 52], [82922, 10, 44], [82933, 10, 47], [82944, 192, 52],
      [83136, 192, 52], [83328, 192, 52], [83520, 192, 52], [83712, 96, 57], [83808, 96, 52],
      [83904, 96, 61], [84000, 96, 52], [84096, 96, 57], [84192, 96, 52], [84288, 96, 61],
      [84384, 96, 52], [84480, 96, 57], [84576, 96, 52], [84672, 96, 61], [84768, 96, 52],
      [84864, 96, 57], [84960, 96, 52], [85056, 96, 61], [85152, 96, 52], [85248, 96, 57],
      [85344, 96, 52], [85440, 96, 61], [85536, 96, 52], [85632, 96, 57], [85728, 96, 52],
      [85824, 96, 61], [85920, 96, 52], [86016, 96, 57], [86112, 96, 52], [86208, 96, 61],
      [86304, 96, 52], [86400, 96, 57], [86496, 96, 52], [86592, 96, 61], [86688, 96, 52],
      [86784, 96, 57], [86880, 96, 54], [86976, 96, 62], [87072, 96, 54], [87168, 96, 57],
      [87264, 96, 54], [87360, 96, 62], [87456, 96, 54], [87552, 96, 57], [87648, 96, 52],
      [87744, 96, 61], [87840, 96, 52], [87936, 96, 57], [88032, 96, 52], [88128, 96, 61],
      [88224, 96, 52], [88320, 96, 52], [88416, 96, 52], [88512, 96, 56], [88608, 96, 52],
      [88704, 96, 52], [88800, 96, 52], [88896, 96, 56], [88992, 63, 52], [89055, 10, 45],
      [89066, 10, 49], [89077, 10, 52], [89088, 192, 57], [89280, 192, 57], [89472, 192, 57],
      [89664, 159, 57], [89823, 10, 45], [89834, 10, 49], [89845, 10, 52], [89856, 192, 57],
      [90048, 192, 57], [90240, 192, 57], [90432, 159, 57], [90591, 10, 45], [90602, 10, 49],
      [90613, 10, 52], [90624, 192, 57], [90816, 192, 57], [91008, 192, 57], [91200, 159, 57],
      [91359, 10, 50], [91370, 10, 54], [91381, 10, 45], [91392, 192, 50], [91584, 192, 50],
      [91776, 192, 50], [91968, 159, 50], [92127, 10, 45], [92138, 10, 49], [92149, 10, 52],
      [92160, 192, 57], [92352, 192, 57], [92544, 192, 57], [92736, 159, 57], [92895, 10, 52],
      [92906, 10, 44], [92917, 10, 47], [92928, 192, 52], [93120, 192, 52], [93312, 192, 52],
      [93504, 159, 52], [93663, 10, 45], [93674, 10, 49], [93685, 10, 52], [93696, 192, 57],
      [93888, 192, 57], [94080, 192, 57], [94272, 159, 57], [94431, 10, 45], [94442, 10, 49],
      [94453, 10, 52], [94464, 192, 57], [94656, 192, 57], [94848, 192, 57], [95040, 159, 57],
      [95199, 10, 45], [95210, 10, 49], [95221, 10, 52], [95232, 192, 57], [95424, 192, 57],
      [95616, 192, 57], [95808, 159, 57], [95967, 10, 45], [95978, 10, 49], [95989, 10, 52],
      [96000, 192, 57], [96192, 159, 57], [96351, 10, 45], [96362, 10, 49], [96373, 10, 52],
      [96384, 192, 57], [96576, 192, 57], [96768, 384, 45], [97152, 384, 45, 49], [97536, 384, 45, 49],
    ],
    "per-elisa:0": [
      [768, 96, 45], [864, 96, 52], [960, 96, 57], [1344, 96, 52], [1440, 96, 52],
      [1536, 96, 56], [1920, 96, 45], [2016, 96, 52], [2112, 96, 57], [3072, 96, 45],
      [3168, 96, 52], [3264, 96, 57], [3648, 96, 52], [3744, 96, 52], [3840, 96, 56],
      [4224, 96, 45], [4320, 96, 52], [4416, 96, 57], [4608, 96, 45], [4704, 96, 52],
      [4800, 96, 57], [5184, 96, 48], [5280, 96, 55], [5376, 96, 60], [5760, 96, 43],
      [5856, 96, 55], [5952, 96, 59], [6336, 96, 45], [6432, 96, 52], [6528, 96, 57],
      [6912, 96, 52], [7008, 96, 52], [7104, 96, 52], [7392, 96, 52], [7488, 96, 52],
      [7776, 96, 51], [7872, 96, 52], [8160, 96, 51], [8256, 96, 52], [9216, 96, 45],
      [9312, 96, 52], [9408, 96, 57], [9792, 96, 52], [9888, 96, 52], [9984, 96, 56],
      [10368, 96, 45], [10464, 96, 52], [10560, 96, 57], [11520, 96, 45], [11616, 96, 52],
      [11712, 96, 57], [12096, 96, 52], [12192, 96, 52], [12288, 96, 56], [12672, 96, 45],
      [12768, 96, 52], [12864, 96, 57], [13248, 96, 45], [13344, 96, 52], [13440, 96, 57],
      [13536, 96, 58, 60], [13632, 96, 57, 60], [13728, 96, 55, 58], [13824, 96, 53], [13920, 96, 57],
      [14016, 96, 60], [14112, 96, 57], [14208, 96, 60], [14304, 96, 57], [14400, 96, 53],
      [14496, 96, 58], [14592, 96, 62], [14688, 96, 58], [14784, 96, 62], [14880, 96, 58],
      [14976, 96, 53], [15072, 96, 52], [15168, 96, 53, 55], [15264, 96, 52], [15360, 96, 53, 55],
      [15456, 96, 52], [15552, 96, 53], [15648, 96, 57], [15744, 96, 60], [15840, 96, 57],
      [15936, 96, 60], [16032, 96, 57], [16128, 96, 53], [16224, 96, 57], [16320, 96, 60],
      [16416, 96, 57], [16512, 96, 60], [16608, 96, 57], [16704, 96, 52], [16800, 96, 57],
      [16896, 96, 60], [16992, 96, 57], [17088, 96, 50], [17184, 96, 53], [17280, 96, 55],
      [17376, 96, 52], [17472, 96, 55], [17568, 96, 52], [17664, 96, 55], [17760, 96, 53],
      [17856, 192, 60, 52], [18144, 96, 53, 55], [18240, 96, 52, 55], [18336, 96, 62, 53], [18432, 192, 60, 52],
      [18624, 192, 53, 57], [18816, 192, 55, 59], [19008, 192, 60], [19296, 96, 53, 55], [19392, 96, 52, 55],
      [19488, 96, 62, 53], [19584, 192, 60, 52], [19776, 192, 53, 57], [19968, 192, 55, 59], [20160, 192, 56, 59],
      [23040, 96, 45], [23136, 96, 52], [23232, 96, 57], [23616, 96, 52], [23712, 96, 52],
      [23808, 96, 56], [24192, 96, 45], [24288, 96, 52], [24384, 96, 57], [25344, 96, 45],
      [25440, 96, 52], [25536, 96, 57], [25920, 96, 52], [26016, 96, 52], [26112, 96, 56],
      [26496, 96, 45], [26592, 96, 52], [26688, 96, 57], [27072, 96, 48], [27168, 96, 55],
      [27264, 96, 60], [27648, 96, 43], [27744, 96, 55], [27840, 96, 59], [28224, 96, 45],
      [28320, 96, 52], [28416, 96, 57], [28800, 96, 52], [28896, 96, 52], [28992, 96, 52],
      [29280, 96, 52], [29376, 96, 52], [29664, 96, 51], [29760, 96, 52], [30048, 96, 51],
      [30144, 96, 52], [31104, 96, 45], [31200, 96, 52], [31296, 96, 57], [31680, 96, 52],
      [31776, 96, 52], [31872, 96, 56], [32256, 96, 45], [32352, 96, 52], [32448, 96, 57],
      [33408, 96, 45], [33504, 96, 52], [33600, 96, 57], [33984, 96, 52], [34080, 96, 52],
      [34176, 96, 56], [34560, 96, 45], [34656, 96, 45], [34752, 96, 45], [34848, 96, 45],
      [34944, 96, 45], [35040, 96, 45], [35136, 96, 45], [35232, 96, 45], [35328, 96, 45],
      [35424, 96, 45], [35520, 96, 45], [35616, 96, 45], [35712, 96, 45], [35808, 96, 45],
      [35904, 96, 45], [36000, 96, 45], [36096, 96, 45], [36192, 96, 45], [36288, 96, 45],
      [36384, 96, 45], [36480, 96, 45], [36576, 96, 45], [36672, 96, 45], [36768, 96, 45],
      [36864, 96, 45], [36960, 96, 45], [37056, 96, 45], [37152, 96, 45], [37248, 96, 45],
      [37344, 96, 45], [37440, 96, 50, 45], [37536, 96, 50, 45], [37632, 96, 50, 45], [37728, 96, 50, 45],
      [37824, 96, 50, 45], [37920, 96, 50, 45], [38016, 96, 51, 45], [38112, 96, 51, 45], [38208, 96, 51, 45],
      [38304, 96, 51, 45], [38400, 96, 51, 45], [38496, 96, 51, 45], [38592, 96, 52, 45], [38688, 96, 52, 45],
      [38784, 96, 52, 45], [38880, 96, 52, 45], [38976, 96, 52, 44], [39072, 96, 52, 44], [39168, 96, 45],
      [39264, 96, 45], [39360, 96, 45], [39456, 96, 45], [39552, 96, 45], [39648, 96, 45],
      [39744, 96, 45], [39840, 96, 45], [39936, 96, 45], [40032, 96, 45], [40128, 96, 45],
      [40224, 96, 45], [40320, 96, 45], [40416, 96, 45], [40512, 96, 45], [40608, 96, 45],
      [40704, 96, 45], [40800, 96, 45], [40896, 96, 45], [40992, 96, 45], [41088, 96, 45],
      [41184, 96, 45], [41280, 96, 45], [41376, 96, 45], [41472, 96, 46], [41568, 96, 46],
      [41664, 96, 46], [41760, 96, 46], [41856, 96, 46], [41952, 96, 46], [42048, 96, 46],
      [42144, 96, 46], [42240, 96, 46], [42336, 96, 46], [42432, 96, 46], [42528, 96, 46],
      [42624, 96, 46], [42720, 96, 46], [42816, 96, 46], [42912, 96, 46], [43008, 96, 46],
      [43104, 96, 46], [43200, 96, 47], [43296, 96, 47], [43392, 96, 47], [43488, 96, 47],
      [43584, 96, 47], [43680, 96, 47], [43776, 384, 48], [44352, 192, 52, 56], [44928, 192, 45],
      [45312, 192, 57, 60], [45504, 192, 57, 60], [45888, 192, 57, 60], [46080, 192, 57, 60], [46464, 192, 57, 60],
      [46656, 192, 57, 60], [48384, 96, 45], [48480, 96, 52], [48576, 96, 57], [48960, 96, 52],
      [49056, 96, 52], [49152, 96, 56], [49536, 96, 45], [49632, 96, 52], [49728, 96, 57],
      [50688, 96, 45], [50784, 96, 52], [50880, 96, 57], [51264, 96, 52], [51360, 96, 52],
      [51456, 96, 56], [51840, 96, 45], [51936, 96, 52], [52032, 96, 57], [52416, 96, 48],
      [52512, 96, 55], [52608, 96, 60], [52992, 96, 43], [53088, 96, 55], [53184, 96, 59],
      [53568, 96, 45], [53664, 96, 52], [53760, 96, 57], [54144, 96, 52], [54240, 96, 52],
      [54336, 96, 52], [54624, 96, 52], [54720, 96, 52], [55008, 96, 51], [55104, 96, 52],
      [55392, 96, 51], [55488, 96, 52], [56448, 96, 45], [56544, 96, 52], [56640, 96, 57],
      [57024, 96, 52], [57120, 96, 52], [57216, 96, 56], [57600, 96, 45], [57696, 96, 52],
      [57792, 96, 57], [58752, 96, 45], [58848, 96, 52], [58944, 96, 57], [59328, 96, 52],
      [59424, 96, 52], [59520, 96, 56], [59904, 192, 45],
    ],
    "inno:0": [
      [0, 384, 48, 55], [384, 384, 48, 55], [768, 384, 48, 53], [1152, 384, 48, 52], [1536, 576, 45],
      [2112, 192, 47, 55], [2304, 384, 48, 55], [2688, 384, 43], [3072, 384, 52], [3456, 384, 52],
      [3840, 384, 50, 55], [4224, 384, 48, 55], [4608, 576, 43], [5184, 192, 43], [5376, 768, 43],
      [6144, 384, 48, 55], [6528, 384, 48, 55], [6912, 384, 48, 53], [7296, 384, 48, 52], [7680, 576, 45],
      [8256, 192, 47, 55], [8448, 384, 48, 55], [8832, 384, 43], [9216, 384, 52], [9600, 384, 52],
      [9984, 384, 50, 55], [10368, 384, 48, 55], [10752, 384, 43], [11136, 384, 43], [11520, 768, 48, 52],
      [12288, 384, 43, 47], [12672, 384, 43, 47], [13056, 384, 43, 48], [13440, 384, 43, 45], [13824, 384, 43, 47],
      [14208, 192, 43, 48], [14400, 192, 50], [14592, 384, 43, 48], [14976, 384, 43, 45], [15360, 384, 43, 47],
      [15744, 384, 43, 47], [16128, 384, 44, 47], [16512, 384, 44, 52], [16896, 384, 45, 52], [17280, 384, 50],
      [17664, 384, 43, 48], [18048, 384, 47], [18432, 384, 48], [18816, 384, 48, 55], [19200, 384, 46],
      [19584, 384, 46], [19968, 576, 45, 60], [20544, 192, 47, 55], [20736, 384, 48, 55], [21120, 384, 53],
      [21504, 384, 53, 48], [21888, 384, 52, 48], [22272, 384, 50, 53], [22656, 384, 48, 55], [23040, 384, 43],
      [23424, 384, 43], [23808, 768, 48, 52],
    ],
  };

  // Riduzione per la partita del Rondò all’Hyruliana di Paolo Scaglia (CC BY 4.0).
  // Bassi e cambi di armonia seguono la versione da camera, negli stessi tick del solista.
  const rondoTheme = ["Dm", "Dm", "Gm Dm", "A7", "Dm", "Bb", "Asus A7", "Dm"];
  const rondoHarmony = [
    ...rondoTheme,
    "F", "C7", "Gm", "F", "Bb", "F", "A7", "A7",
    ...rondoTheme,
    "Dm", "A7", "Gm", "Dm", "G", "C", "Bb", "A7",
    ...rondoTheme,
    "Dm", "Bb", "A7", "Dm",
  ];
  // Fondamentale, basso alternato e accordo degli archi.
  const rondoVoicings = {
    Dm: [50, 45, [53, 57, 62]], Gm: [43, 50, [55, 58, 62]],
    A7: [45, 52, [55, 57, 61]], Asus: [45, 52, [55, 57, 62]],
    Bb: [46, 53, [53, 58, 62]], F: [41, 48, [53, 57, 60]],
    C7: [48, 55, [52, 58, 60]], G: [43, 50, [55, 59, 62]], C: [48, 55, [52, 55, 60]],
  };
  const ensembleLevels = { B: .84, S: .66, P: .68, R: .76, D: .71 };
  const namedRoles = {
    violino: "S", viola: "S", violoncello: "S", contrabbasso: "B",
    flauto: "R", oboe: "R", clarinetto: "R", fagotto: "B",
    corno: "S", tromba: "R", trombone: "S",
    celesta: "P", pianoforte: "P", arpa: "P", clavicembalo: "P", chitarra: "P",
  };
  // Keep the colours that share the player's register a little farther back.
  const sectionBalance = {
    ocarina: { B: 1.08, S: 1.03, P: 1.05, R: .85, D: .92 },
    arpa: { B: 1.12, S: .94, P: .82, R: .86, D: .90 },
    fisarmonica: { B: .92, S: .89, P: 1.08, R: .88, D: .94 },
    tamburo: { B: 1.02, S: 1.05, P: 1.12, R: 1.16, D: .65 },
    clavicembalo: { B: 1.12, S: 1.05, P: .82, R: .86, D: .87 },
    violoncello: { B: .87, S: .81, P: 1.08, R: .90, D: .87 },
    pianoforte: { B: .99, S: 1.10, P: .88, R: .87, D: .87 },
  };
  const interludeLift = { B: .11, S: .18, P: .16, R: .22, D: .10 };
  // Matched against the written bass and inner voices of the Marcia turca.
  // The trim also leaves room for the shorter drum and keyboard attacks.
  const backingTrims = {
    "martino:0": 1.52, "inno:0": 1.23, "inno:1": 1.10, "per-elisa:0": 1.33, "marcia-turca:0": 1.43,
    "sonata-n5:0": 1.27, "sonata-n5:1": 1.64, "sonata-n5:2": 1.49, "minuetto-sol:0": 1.22,
    "greensleeves:0": 1.27, "au-clair:0": 1.46, "stellina:0": 1.45, "girotondo:0": 1.44,
    "auld-lang-syne:0": 1.44, "pioggia:0": 1.44, "danza-dei-korogu:0": 1.31,
    "primavera-korogu:0": 1.46, "danza-dei-korogu-duetto-completo:0": 1.32,
    "lanterna-lago:0": 1.17, "estate-gerudo:0": 1.08, "vento-rovine:0": 1.12, "sangue-dei-gerudo:0": 1.12,
    "lucciole:0": 1.07, "ponte-rame:0": 1.10, "corde-del-vento:0": 1.07, "pavane-faure:0": 1.08,
    "valzer-di-vetro:0": 1.12, "valzer-di-vetro-ensemble-completo:0": 1.27,
    "sicilienne-faure-ensemble:0": 1.31, "la-follia-ensemble:0": 1.15,
    "first-light-pianoforte:0": .79, "a-kind-of-hope:0": .89,
    "prova-arpa-lago:0": 1.34, "prova-fisarmonica-festa:0": 1.68, "prova-violoncello-notturno:0": 1.62,
    "prova-tamburo-festa:0": .72, "prova-clavicembalo-salotto:0": .72,
  };

  function rondoArrangement(beat) {
    const notes = [];
    for (const [bar, harmony] of rondoHarmony.entries()) {
      const chords = harmony.split(" ");
      const span = 4 / chords.length;
      const closing = bar === rondoHarmony.length - 1;
      const quieter = bar >= 24 && bar < 32;
      const reprise = bar >= 32;
      const dynamic = quieter ? .75 : reprise ? 1 : .86;
      for (const [index, chord] of chords.entries()) {
        const [root, fifth, strings] = rondoVoicings[chord];
        const start = (4 * bar + index * span) * beat;
        notes.push([start, (closing ? 4 : 1.62) * beat, "B", dynamic, root]);
        if (span === 4 && !closing) notes.push([start + 2 * beat, 1.47 * beat, "B", dynamic * .81, fifth]);
        const sustainAt = quieter || closing ? 0 : .5;
        notes.push([start + sustainAt * beat, (span - sustainAt - (closing ? 0 : .13)) * beat,
          "S", dynamic, ...strings]);
        if (!quieter && !closing) {
          notes.push([start + beat, .61 * beat, "P", dynamic * .69, strings[0], strings[2]]);
          if (span === 4) {
            notes.push([start + (reprise ? 2.5 : 3) * beat, .58 * beat, "P", dynamic * .74, strings[1]]);
          }
        }
      }
    }
    return notes;
  }

  function orchestrateWritten(rows, ticksPerBeat, sustained) {
    return rows.flatMap(([tick, length, ...pitches]) => {
      pitches.sort((a, b) => a - b);
      const bass = pitches[0] < 55 ? pitches.shift() : undefined;
      const voices = [];
      if (bass !== undefined) voices.push([tick, length, "B", .86, bass]);
      if (pitches.length) {
        const role = sustained && length >= ticksPerBeat ? "S" : "P";
        voices.push([tick, length, role, role === "S" ? .55 : .74, ...pitches]);
      }
      return voices;
    });
  }

  function writtenPartsFor(songId, trackIndex = 0) {
    return (writtenParts[songId + ":" + trackIndex] ?? []).map((row) => [...row]);
  }

  function firstAfter(values, time, timeOf) {
    let first = 0;
    let end = values.length;
    while (first < end) {
      const middle = Math.floor((first + end) / 2);
      if (timeOf(values[middle]) <= time) first = middle + 1;
      else end = middle;
    }
    return first;
  }

  function leadRegister(intervals) {
    const pitches = new Map();
    for (const { start, end, pitch, pulse, family } of intervals) {
      if (pulse || family === "tamburo") continue;
      if (!pitches.has(pitch)) pitches.set(pitch, []);
      const notes = pitches.get(pitch);
      notes.push([start, Math.max(notes.at(-1)?.[1] ?? 0, end)]);
    }
    return (pitch, time) => {
      const notes = pitches.get(pitch);
      if (!notes) return false;
      const first = firstAfter(notes, time + .055, ([start]) => start);
      return first > 0 && notes[first - 1][1] > time;
    };
  }

  function scoreMix(track, secondsAt, speed) {
    const sections = track?.sections?.map(({ fromTick, family }) => ({ time: secondsAt(fromTick), family })) ?? [];
    const intervals = (track?.notes ?? []).map(({ start, end, pitch, pulse }) => ({
      start: secondsAt(start), end: secondsAt(end), pitch, pulse,
    })).sort((a, b) => a.start - b.start);
    const handoff = .075 * speed;
    const gap = .57 * speed;
    const rests = [];
    let previousEnd = 0;
    let sectionIndex = 0;
    for (const note of intervals) {
      while (sections[sectionIndex + 1]?.time <= note.start) sectionIndex++;
      note.family = sections[sectionIndex]?.family;
      if (note.start - previousEnd >= gap) rests.push([previousEnd, note.start]);
      previousEnd = Math.max(previousEnd, note.end);
    }
    const final = secondsAt(track?.endTick ?? 0);
    if (final - previousEnd >= gap) rests.push([previousEnd, final]);
    const changes = sections.slice(1).flatMap(({ time }) => [time - handoff, time + handoff]);
    for (const [start, end] of rests) changes.push(start, start + handoff, end - handoff, end);
    changes.sort((a, b) => a - b);

    function gainAt(role, time) {
      const next = firstAfter(sections, time, (section) => section.time);
      const before = sections[Math.max(0, next - 1)]?.family ?? "ocarina";
      const upcoming = sections[next];
      const previous = sections[next - 1];
      const currentGain = (sectionBalance[before] ?? sectionBalance.ocarina)[role];
      let level = currentGain;
      if (next > 0 && upcoming && upcoming.time - time < handoff) {
        const upcomingGain = (sectionBalance[upcoming.family] ?? sectionBalance.ocarina)[role];
        level += (upcomingGain - currentGain) * (1 - (upcoming.time - time) / handoff) * .5;
      } else if (next > 1 && time - previous.time < handoff) {
        const previousGain = (sectionBalance[sections[next - 2].family] ?? sectionBalance.ocarina)[role];
        level += (previousGain - currentGain) * (1 - (time - previous.time) / handoff) * .5;
      }
      const restIndex = firstAfter(rests, time, ([start]) => start) - 1;
      if (restIndex >= 0) {
        const [start, end] = rests[restIndex];
        if (time < end) level += interludeLift[role] * Math.min(1, (time - start) / handoff, (end - time) / handoff);
      }
      return level;
    }

    return {
      ownsPitch: leadRegister(intervals),
      gains(role, start, end) {
        const points = [[0, gainAt(role, start)]];
        let index = firstAfter(changes, start, (time) => time);
        for (; changes[index] < end; index++) {
          const time = changes[index];
          if (time === changes[index - 1]) continue;
          points.push([(time - start) / speed, gainAt(role, time)]);
        }
        if (changes.length) points.push([(end - start) / speed, gainAt(role, end)]);
        return points;
      },
    };
  }

  function makeEnsemble(rows, { from, until, speed, secondsAt, dynamic = false, mix, trim, separateLead = false }) {
    const writtenAttacks = new Map();
    for (const [index, [tick, length, role, ...tones]] of rows.entries()) {
      const named = Object.hasOwn(namedRoles, role);
      if (!named && (!Object.hasOwn(ensembleLevels, role) || (secondsAt(tick + length) - secondsAt(tick)) / speed < .018)) continue;
      const attack = writtenAttacks.get(tick) ?? new Set();
      for (const pitch of dynamic ? tones.slice(1) : tones) attack.add(named ? index + ":" + pitch : role + pitch);
      writtenAttacks.set(tick, attack);
    }
    const events = new Map();
    for (const [tick, length, role, ...tones] of rows) {
      const named = Object.hasOwn(namedRoles, role);
      const mixRole = named ? namedRoles[role] : role;
      if (!Object.hasOwn(ensembleLevels, mixRole)) continue;
      const sourceStart = secondsAt(tick);
      if (sourceStart >= until - 1e-7) continue;
      const continued = sourceStart < from - 1e-7;
      const start = Math.max(from, sourceStart);
      const end = Math.min(until, secondsAt(tick + length));
      const voiceDuration = (end - start) / speed;
      if (named ? voiceDuration <= 0 : voiceDuration < .018 || (continued && (role === "P" || role === "D"))) continue;
      const strength = dynamic ? tones.shift() : 1;
      const velocity = Math.min(1, trim * ensembleLevels[mixRole] * strength);
      const normalization = 1 / Math.sqrt(Math.max(1, writtenAttacks.get(tick)?.size ?? 0));
      const event = events.get(start) ?? { start: (start - from) / speed, duration: 0, voices: [], ensemble: true };
      const gains = mix.gains(mixRole, start, end);
      const varying = gains.some(([, level]) => Math.abs(level - gains[0][1]) > .002);
      for (const note of tones) {
        const doubling = separateLead && (role === "P" || role === "S") && mix.ownsPitch(note, sourceStart);
        const lower = note - 12;
        // Keep the chord, but let the lead own its register on shared attacks.
        const pitch = doubling && lower >= 40 && !tones.includes(lower) && !mix.ownsPitch(lower, sourceStart) ? lower : note;
        const unisonLevel = doubling && pitch === note ? .48 : 1;
        const voice = { pitch, duration: voiceDuration, velocity: velocity * unisonLevel * (varying ? 1 : gains[0][1]),
          role, continued, normalization,
          ...(named ? { mixRole, dynamic: strength } : {}),
          ...(named && continued ? { sampleOffset: (start - sourceStart) / speed } : {}),
          ...(varying ? { gainPoints: gains } : {}) };
        if (named) {
          event.voices.push(voice);
          continue;
        }
        const index = event.voices.findIndex((entry) => entry.pitch === pitch && entry.role === role);
        const previous = event.voices[index];
        if (!previous) event.voices.push(voice);
        else if ((previous.continued && !continued) ||
            (previous.continued === continued && previous.duration < voiceDuration)) {
          event.voices[index] = voice;
        }
      }
      if (event.voices.length) events.set(start, event);
    }
    return [...events.values()].sort((a, b) => a.start - b.start).map((event) => ({
      ...event, duration: Math.max(...event.voices.map(({ duration }) => duration)),
    }));
  }

  function makeBacking({ songId, trackIndex = 0, track, ticksPerBeat, tempoChanges, duration, from = 0, speed = 1 }) {
    if (!Number.isFinite(ticksPerBeat) || ticksPerBeat <= 0 || !Number.isFinite(from) ||
        duration <= 0 || !Number.isFinite(duration) || !Number.isFinite(speed) || speed <= 0) return [];
    const { secondsAt, tickAt } = tempoTimeline(ticksPerBeat, tempoChanges);
    const until = from + duration;
    const repertoire = typeof module === "object" ? require("./bardbound-repertoire.js") :
      typeof BardboundRepertoire === "undefined" ? null : BardboundRepertoire;
    const sourceId = repertoire?.backingSourceFor(songId) ?? songId;
    const trackKey = sourceId + ":" + trackIndex;
    const render = (rows, options) => makeEnsemble(rows, { from, until, speed, secondsAt,
      mix: scoreMix(track, secondsAt, speed), trim: backingTrims[trackKey] ?? 1, ...options });
    if (Array.isArray(track?.backingRows)) return render(track.backingRows, { dynamic: true });
    const writtenEdition = repertoire?.backingFor(songId);
    const renderWritten = (rows, separateLead = true) => {
      if (writtenEdition) rows = [...rows, ...writtenEdition];
      const performed = typeof module === "object" ? require("./family-performances.js") :
        typeof OcarinaHeroFamilyPerformances === "undefined" ? null : OcarinaHeroFamilyPerformances;
      return render(performed?.backingRows(rows, track) ?? rows, { dynamic: true, separateLead });
    };
    if (sourceId === songId && writtenEdition) return renderWritten([]);
    const performance = performances.backingFor(sourceId, concertScores.backing, harmonicScores, ticksPerBeat);
    if (Array.isArray(performance)) return renderWritten(performance);
    const ensemble = ensembleScores[trackKey] ?? concertScores.backing[trackKey];
    if (ensemble) {
      return writtenEdition
        ? renderWritten(ensemble.map(([at, length, role, ...pitches]) => [at, length, role, .83, ...pitches]))
        : render(ensemble);
    }
    if (sourceId === "rondo-all-hyruliana" && trackIndex === 0) {
      return renderWritten(rondoArrangement(ticksPerBeat), sourceId !== songId);
    }
    const harmonic = harmonicScores[trackKey];
    if (harmonic) return renderWritten(harmonic);
    const written = writtenParts[trackKey];
    if (written) return renderWritten(orchestrateWritten(written, ticksPerBeat, sourceId === "inno"), sourceId !== songId);
    if (writtenEdition) return renderWritten([]);

    const events = [];
    const firstBeat = Math.max(0, Math.floor(tickAt(from) / ticksPerBeat));
    const lastBeat = Math.ceil(tickAt(until) / ticksPerBeat);
    const stride = Math.max(1, Math.ceil((lastBeat - firstBeat) / 32768));
    const pulseStep = (beat) => {
      const afterPulse = secondsAt(beat * ticksPerBeat) + .1 * speed;
      return Math.max(stride, Math.ceil(tickAt(afterPulse) / ticksPerBeat) - beat);
    };
    for (let beat = firstBeat; beat < lastBeat; beat += pulseStep(beat)) {
      const sourceStart = secondsAt(beat * ticksPerBeat);
      if (sourceStart < from - 1e-7 || sourceStart >= until - 1e-7) continue;
      events.push({ start: Math.max(0, sourceStart - from) / speed, duration: Math.min(.135, (until - sourceStart) / speed),
        voices: [], accent: .37 });
    }
    return events;
  }

  return { makeBacking, writtenPartsFor };
})(typeof module === "object" ? require("./music.js") : OcarinaHeroMusic,
  typeof module === "object" ? require("./ensemble-scores.js") : OcarinaHeroEnsembleScores,
  typeof module === "object" ? require("./concert-scores.js") : OcarinaHeroConcert,
  typeof module === "object" ? require("./ensemble-play.js") : OcarinaHeroEnsemblePlay,
  typeof module === "object" ? require("./harmonic-scores.js") : OcarinaHeroHarmonicScores);

if (typeof module === "object") module.exports = OcarinaHeroAccompaniment;

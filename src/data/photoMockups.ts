import type { PhotoMockup, MockupSlot, Quad, Point } from '../utils/mockupRenderer';
// Original generated denim photograph, with four precisely mapped photo windows.
export const DENIM_MOCKUP: PhotoMockup = {
  id:'denim-pocket', group:'Tabletop', preview:'/mockups/denim-pocket-preview.webp', name:'Denim Pocket', image:'/mockups/denim-pocket.webp', width:1122, height:1402,
  slots:[
    { label:'Pocket', paper:[[578,76],[912,169],[841,415],[767,435],[697,445],[483,452]], corners:[[590,124],[879,206],[773,570],[485,488]], visible:[[579,117],[890,198],[817,425],[767,435],[697,445],[507,454],[493,447]] },
    { label:'Left', paper:[[23,440],[326,348],[489,829],[178,915]], caption:[[184,824],[358,769],[376,837],[205,893]], corners:[[56,477],[321,392],[435,732],[169,817]], visible:[[50,470],[326,382],[414,650],[379,755],[169,825]] },
    { label:'Center', paper:[[466,495],[777,596],[620,1087],[307,995]], caption:[[355,920],[626,1000],[609,1066],[330,985]], corners:[[474,542],[740,631],[624,986],[355,905]], zIndex:1 },
    { label:'Right', paper:[[661,642],[1024,610],[1072,1120],[721,1153]], caption:[[738,1054],[1035,1027],[1048,1094],[746,1120]], corners:[[699,680],[1004,652],[1039,1021],[734,1047]] }
  ]
};

// Each scene preserves the real photographed paper and uses its own perspective.
// The slot geometry is measured in source pixels, clockwise from the print's top left.
function mapped(label:string, aperture:Quad, margins:readonly [number,number,number,number], options:Partial<MockupSlot>={}):MockupSlot {
  const [a,b,c,d]=aperture;
  const uv=(u:number,v:number):Point=>[
    a[0]*(1-u)*(1-v)+b[0]*u*(1-v)+c[0]*u*v+d[0]*(1-u)*v,
    a[1]*(1-u)*(1-v)+b[1]*u*(1-v)+c[1]*u*v+d[1]*(1-u)*v
  ];
  const rect=(l:number,t:number,r:number,bt:number):Quad=>[uv(l,t),uv(r,t),uv(r,bt),uv(l,bt)];
  const [l,t,r,bt]=margins;
  const dist=(p:Point,q:Point)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  return {
    label, corners:rect(-.037,-.037,1.037,1.037),
    photoRatio:(dist(a,b)+dist(c,d))/(dist(a,d)+dist(b,c)),
    paper:rect(-l,-t,1+r,1+bt),
    caption:rect(.04,1+bt*.16,.96,1+bt*.82),
    ...options
  };
}
const scene=(id:string,name:string,group:PhotoMockup['group'],slots:MockupSlot[],width=1122,height=1402):PhotoMockup=>({
  id,name,group,slots,width,height,image:'/mockups/'+id+'.webp',preview:'/mockups/'+id+'-preview.webp'
});

export const PHOTO_MOCKUPS:readonly PhotoMockup[]=[
  {
    id:'birthday-balloons',name:'Birthday Balloons',group:'Birthday & Celebrations',
    width:1068,height:1473,image:'/mockups/birthday-foreground.webp',preview:'/mockups/birthday-balloons-preview.webp',
    birthday:{
      wall:'/mockups/birthday-wall.webp',balloons:'/mockups/birthday-digits.webp',
      digits:[[36,23,322,415],[427,23,231,407],[734,23,297,408],[1088,22,287,411],[1425,24,316,407],
        [35,466,293,407],[376,465,304,408],[733,467,301,405],[1076,461,306,413],[1439,462,306,411]],
      balloonTop:.13,balloonHeight:.52
    },
    slots:[{
      label:'Photo',photoRatio:.892,opaqueAperture:true,
      corners:[[284,511],[804,507],[804,1090],[286,1090]],
      paper:[[261,478],[827,472],[827,1245],[262,1247]],
      caption:[[365,1111],[799,1111],[799,1224],[365,1224]],
      occluders:[[[250,1126],[281,1111],[312,1110],[344,1124],[365,1155],[366,1181],[346,1223],[305,1259],[258,1281],[238,1229]]]
    }]
  },
  // Valentine scenes use fully visible neutral apertures, not chroma-keyed windows.
  scene('love-letter','Love Letter',"Valentine's Day",[
    mapped('Photo',[[214,329],[804,329],[804,1045],[214,1045]],[.054,.052,.052,.24],{
      opaqueAperture:true,corners:[[214,329],[804,329],[804,1045],[214,1045]],
      paper:[[183,293],[834,293],[834,1217],[183,1217]]
    }),
  ],1024,1536),
  scene('red-velvet','Red Velvet',"Valentine's Day",[
    mapped('Top',[[56,200],[471,147],[533,575],[113,633]],[.075,.07,.066,.29],{
      opaqueAperture:true,corners:[[56,200],[471,147],[533,575],[113,633]],
      paper:[[28,175],[495,115],[578,693],[104,758]]
    }),
    mapped('Bottom',[[511,770],[942,820],[891,1269],[455,1218]],[.06,.071,.065,.29],{
      opaqueAperture:true,corners:[[511,770],[942,820],[891,1269],[455,1218]],
      paper:[[488,738],[971,794],[904,1401],[413,1347]]
    }),
  ],1024,1536),
  scene('our-story','Our Story',"Valentine's Day",[
    mapped('Top left',[[103,258],[442,221],[474,585],[136,622]],[.055,.06,.055,.25],{
      opaqueAperture:true,corners:[[103,258],[442,221],[474,585],[136,622]],
      paper:[[84,241],[457,199],[499,672],[126,712]]
    }),
    mapped('Top right',[[591,242],[934,268],[902,630],[558,603]],[.055,.06,.055,.25],{
      opaqueAperture:true,corners:[[591,242],[934,268],[902,630],[558,603]],
      paper:[[575,222],[951,250],[911,719],[532,690]]
    }),
    mapped('Bottom',[[335,787],[690,793],[680,1170],[323,1163]],[.055,.055,.055,.24],{
      opaqueAperture:true,corners:[[335,787],[690,793],[680,1170],[323,1163]],
      paper:[[317,766],[707,773],[694,1260],[302,1254]]
    }),
  ],1024,1536),
  DENIM_MOCKUP,
  scene('silk-trio','Silk Trio','Tabletop',[
    mapped('Top',[[533,76],[885,152],[823,507],[471,446]],[.055,.065,.055,.24]),
    mapped('Left',[[54,594],[386,499],[482,856],[150,949]],[.055,.065,.055,.26]),
    mapped('Right',[[715,710],[1022,882],[830,1244],[515,1076]],[.055,.065,.055,.24]),
  ]),
  scene('lace-trio','Lace & Wood','Tabletop',[
    mapped('Top',[[473,187],[758,181],[772,534],[484,543]],[.07,.07,.07,.22]),
    mapped('Left',[[84,536],[373,468],[459,822],[166,897]],[.065,.065,.065,.22]),
    mapped('Right',[[685,707],[978,780],[889,1154],[585,1073]],[.065,.065,.065,.21]),
  ]),
  scene('blue-camera','Blue Instant','Cameras',[
    mapped('Photo',[[403,146],[711,146],[711,562],[405,564]],[.065,.08,.065,.16]),
  ]),
  scene('camera-spread','Camera Roll','Cameras',[
    mapped('Top right',[[706,263],[997,318],[941,608],[649,554]],[.065,.065,.065,.23]),
    mapped('Top left',[[237,509],[530,482],[564,759],[267,792]],[.07,.065,.07,.24]),
    mapped('Bottom left',[[184,957],[479,899],[535,1192],[239,1251]],[.065,.065,.065,.23]),
    mapped('Bottom right',[[643,845],[942,881],[901,1179],[601,1144]],[.065,.065,.065,.23]),
  ]),
  scene('white-camera','Flash Print','Cameras',[
    mapped('Photo',[[968,111],[1180,420],[659,769],[470,450]],[.065,.055,.065,.18],{
      paper:[[977,83],[1211,423],[550,869],[362,500]],
      caption:[[451,509],[618,779],[561,815],[394,548]]
    }),
  ],1254,1254),
  scene('handheld-camera','In the Moment','In Hand',[
    mapped('Left',[[99,574],[478,491],[569,878],[187,964]],[.055,.08,.055,.21],{
      paper:[[64,544],[502,441],[587,909],[176,1087]],
      occluders:[[[482,965],[515,961],[554,984],[568,1027],[548,1075],[481,1083],[439,1057]]]
    }),
    mapped('Right',[[683,521],[1049,634],[933,1020],[565,915]],[.065,.075,.065,.24],{
      paper:[[673,472],[1092,595],[928,1153],[519,1026]],
      occluders:[[[482,965],[515,961],[554,984],[568,1027],[548,1075],[481,1083],[439,1057]]],
      zIndex:1
    }),
  ]),
  scene('denim-in-hand','Denim in Hand','In Hand',[
    mapped('Photo',[[295,199],[865,244],[808,929],[250,894]],[.065,.065,.065,.18],{
      paper:[[258,143],[910,188],[834,1101],[202,1067]],
      occluders:[[[157,935],[223,923],[282,929],[331,969],[334,1017],[301,1073],[240,1102],[177,1098],[132,1044]]]
    }),
  ]),
];
export const MOCKUP_GROUPS:readonly PhotoMockup['group'][]=['Birthday & Celebrations',"Valentine's Day",'Tabletop','Cameras','In Hand'];

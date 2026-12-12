export const WORLDS=[
 {id:"village",name:"Làng quê",description:"Ruộng lúa, ao sen, nhà ngói",ground:"#c5ca98",path:"#e6cba0",water:"#65a59c",rice:"#b6a342",pond:true},
 {id:"city",name:"Khu phố",description:"Nhà nhiều tầng, vỉa hè, vạch qua đường",ground:"#b7c0bc",path:"#747f85",water:"#65a59c",rice:"#7e9a70",pond:false},
 {id:"school",name:"Sân trường",description:"Dãy lớp học, sân chơi, cột cờ",ground:"#c6c8b1",path:"#d0b991",water:"#65a59c",rice:"#89a76e",pond:false},
 {id:"reading",name:"Phòng đọc sách",description:"Phòng mở phía camera, kệ sách, ghế, đèn, thảm và cửa sổ",ground:"#c9ad89",path:"#d8c3a3",water:"#789b96",rice:"#81937b",pond:false},
 {id:"forest",name:"Rừng núi",description:"Thông, đá, hồ và đường mòn",ground:"#899b71",path:"#c5b28a",water:"#518e91",rice:"#82945f",pond:true}
];
export const worldById=new Map(WORLDS.map(w=>[w.id,w]));
export function applyWorld(project,id){
 const theme=worldById.get(id);if(!theme)throw Error("Bối cảnh không hợp lệ");
 const p=structuredClone(project);Object.assign(p.world,{theme:id,ground:theme.ground,path:theme.path,water:theme.water,rice:theme.rice});return p;
}

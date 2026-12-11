// Shared catalog: data only, usable by Node validation and browser.
export const CHARACTERS=[
 {id:"gardener",name:"Người làm vườn",description:"Mũ len, giỏ rau và bình tưới"},
 {id:"farmer",name:"Người nông dân",description:"Nón lá, áo nâu, không đeo giỏ"},
 {id:"student",name:"Học sinh",description:"Tóc đen, áo sơ mi, cặp sách"},
 {id:"elder",name:"Người cao tuổi",description:"Tóc bạc, kính tròn, áo giản dị"},
 {id:"worker",name:"Người công nhân",description:"Mũ bảo hộ, áo có dải phản quang"}
];
export const PROPS=[
 {id:"bench",name:"Ghế gỗ",category:"Đồ dùng",height:1.4,color:"#9f7044",cross:false,solid:.65},
 {id:"fence",name:"Hàng rào tre",category:"Kiến trúc",height:1.8,color:"#bd9b59",cross:false,solid:.45},
 {id:"lantern",name:"Đèn lồng",category:"Đồ dùng",height:2.7,color:"#bb5944",cross:true,solid:.2},
 {id:"well",name:"Giếng nước",category:"Kiến trúc",height:2.4,color:"#8e9385",cross:true,solid:.85},
 {id:"banana",name:"Cây chuối",category:"Cây cối",height:4.7,color:"#72954e",cross:true,solid:.3},
 {id:"flower",name:"Bụi hoa",category:"Cây cối",height:1.4,color:"#d98b83",cross:true,solid:0},
 {id:"cart",name:"Xe kéo gỗ",category:"Phương tiện",height:1.6,color:"#a27c51",cross:false,solid:.8},
 {id:"stall",name:"Quầy hàng nhỏ",category:"Kiến trúc",height:3.4,color:"#c79054",cross:false,solid:1.1}
];
export const characterIds=new Set(CHARACTERS.map(x=>x.id));
export const propById=new Map(PROPS.map(x=>[x.id,x]));

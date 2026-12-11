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
 {id:"stall",name:"Quầy hàng nhỏ",category:"Kiến trúc",height:3.4,color:"#c79054",cross:false,solid:1.1},
 {"id":"bridge","name":"Cầu gỗ","category":"Kiến trúc","height":1.7,"color":"#ad8354","cross":false,"solid":0.7,"width":4.8},
 {"id":"table","name":"Bàn gỗ","category":"Nội thất","height":1.5,"color":"#9f7551","cross":false,"solid":0.6,"width":2.9},
 {"id":"crate","name":"Thùng trái cây","category":"Đồ dùng","height":1.05,"color":"#b98c58","cross":true,"solid":0.35,"width":1.5},
 {"id":"bicycle","name":"Xe đạp","category":"Phương tiện","height":2,"color":"#527f79","cross":false,"solid":0.4,"width":3},
 {"id":"bus","name":"Xe buýt","category":"Phương tiện","height":3,"color":"#caaf66","cross":false,"solid":1.2,"width":6.1},
 {"id":"bookcase","name":"Tủ sách","category":"Nội thất","height":3.1,"color":"#a78056","cross":false,"solid":0.65,"width":2.7},
 {"id":"blackboard","name":"Bảng lớp","category":"Trường học","height":2.8,"color":"#446f64","cross":false,"solid":0.35,"width":3.8},
 {"id":"desk","name":"Bàn học","category":"Trường học","height":1.6,"color":"#ba9765","cross":false,"solid":0.55,"width":2},
 {"id":"mushroom","name":"Cụm nấm","category":"Cây cối","height":1.65,"color":"#be7054","cross":true,"solid":0,"width":2.2},
 {"id":"pine","name":"Cây thông","category":"Cây cối","height":5.7,"color":"#52745a","cross":true,"solid":0.35,"width":3.4},
 {"id":"arch","name":"Cổng vườn","category":"Kiến trúc","height":3.5,"color":"#b78a57","cross":false,"solid":0.35,"width":4},
 {"id":"windmill","name":"Cối xay gió","category":"Kiến trúc","height":5.4,"color":"#bc9870","cross":true,"solid":0.65,"width":4.7}
];
export const characterIds=new Set(CHARACTERS.map(x=>x.id));
export const propById=new Map(PROPS.map(x=>[x.id,x]));

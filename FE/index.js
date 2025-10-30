
const clientIo=io("http://localhost:3000",{
    auth:{
        authorization:"bearer token"
    }
})
const adminIo=io("http://localhost:3000/admin")

clientIo.emit("sayHi","hi from FE")
clientIo.on("sayHiBE",(date)=>{
    console.log(data);
})

clientIo.on("connect",()=>{
    console.log("client connected");
})
clientIo.on("userDisconnected",(data)=>{
    console.log(data);
})
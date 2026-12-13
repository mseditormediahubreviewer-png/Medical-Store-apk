import React, {useEffect,useMemo,useState} from "react";
import {SafeAreaView,View,Text,TextInput,TouchableOpacity,ScrollView,StyleSheet,Alert} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {StatusBar} from "expo-status-bar";
import {CameraView,useCameraPermissions} from "expo-camera";

const SEED_MEDICINES=[
{id:"1",name:"Panadol",generic:"Paracetamol",strength:"500 mg",form:"Tablet",company:"GSK"},
{id:"2",name:"Brufen",generic:"Ibuprofen",strength:"400 mg",form:"Tablet",company:"Abbott"},
{id:"3",name:"Augmentin",generic:"Amoxicillin + Clavulanic Acid",strength:"625 mg",form:"Tablet",company:"GSK"},
{id:"4",name:"Rigix",generic:"Cetirizine",strength:"10 mg",form:"Tablet",company:"AGP"},
{id:"5",name:"Disprin",generic:"Aspirin",strength:"300 mg",form:"Tablet",company:"Reckitt"},
{id:"6",name:"ORS",generic:"Oral Rehydration Salts",strength:"Sachet",form:"Powder",company:"Various"}
];
const STORAGE={inventory:"ms_inventory_v2",custom:"ms_custom_medicines_v1",codes:"ms_medicine_codes_v1",payments:"ms_payment_accounts_v1",store:"ms_store_name_v1"};
const money = v => "Rs " + (Number(v)||0).toLocaleString("en-PK");
export default function App(){
 const [tab,setTab]=useState("Home");
 const [query,setQuery]=useState("");
 const [inventory,setInventory]=useState([]);
 const [custom,setCustom]=useState([]);
 const [codes,setCodes]=useState({});
 const [accounts,setAccounts]=useState([]);
 const [store,setStore]=useState("Meri Medical Store");
 const [picked,setPicked]=useState(null);
 const [retail,setRetail]=useState("");
 const [wholesale,setWholesale]=useState("");
 const [scanValue,setScanValue]=useState("");
 const [scanResult,setScanResult]=useState(null);
 const [scanLocked,setScanLocked]=useState(false);
 const [newName,setNewName]=useState("");
 const [newGeneric,setNewGeneric]=useState("");
 const [newCompany,setNewCompany]=useState("");
 const [newStrength,setNewStrength]=useState("");
 const [newForm,setNewForm]=useState("Tablet");
 const [accountType,setAccountType]=useState("EasyPaisa");
 const [holder,setHolder]=useState("");
 const [accountNumber,setAccountNumber]=useState("");
 const [bankName,setBankName]=useState("");
 const [iban,setIban]=useState("");
 const [editingStore,setEditingStore]=useState(false);
 const [permission,requestPermission]=useCameraPermissions();
 useEffect(()=>{(async()=>{try{
  const [a,b,c,d,e]=await Promise.all(Object.values(STORAGE).map(k=>AsyncStorage.getItem(k)));
  if(a)setInventory(JSON.parse(a)); if(b)setCustom(JSON.parse(b)); if(c)setCodes(JSON.parse(c)); if(d)setAccounts(JSON.parse(d)); if(e)setStore(e);
 }catch(err){Alert.alert("Storage","Saved data load nahi ho saka.");}})();},[]);
 useEffect(()=>{AsyncStorage.setItem(STORAGE.inventory,JSON.stringify(inventory)).catch(()=>{});},[inventory]);
 useEffect(()=>{AsyncStorage.setItem(STORAGE.custom,JSON.stringify(custom)).catch(()=>{});},[custom]);
 useEffect(()=>{AsyncStorage.setItem(STORAGE.codes,JSON.stringify(codes)).catch(()=>{});},[codes]);
 useEffect(()=>{AsyncStorage.setItem(STORAGE.payments,JSON.stringify(accounts)).catch(()=>{});},[accounts]);
 useEffect(()=>{AsyncStorage.setItem(STORAGE.store,store).catch(()=>{});},[store]);
 const catalogue=useMemo(()=>[...SEED_MEDICINES,...custom], [custom]);
 const results=useMemo(()=>{const q=query.trim().toLowerCase();return q?catalogue.filter(m=>Object.values(m).join(" ").toLowerCase().includes(q)):catalogue;},[query,catalogue]);
 function addToInventory(m,r=retail,w=wholesale){
  const rr=Number(r),ww=Number(w);
  if(!String(r).trim()||!String(w).trim()||!Number.isFinite(rr)||!Number.isFinite(ww)||rr<0||ww<0){Alert.alert("Prices enter karein","Retail aur wholesale price PKR mein likhein.");return false;}
  setInventory(old=>old.some(x=>x.id===m.id)?old.map(x=>x.id===m.id?{...x,retail:rr,wholesale:ww}:x):[...old,{...m,retail:rr,wholesale:ww}]);
  setPicked(null);setRetail("");setWholesale("");return true;
 }
 function handleScan(data){
  if(scanLocked||!data)return; setScanLocked(true);setScanValue(data);
  const byCode=codes[data];
  const match=byCode?catalogue.find(m=>m.id===byCode):catalogue.find(m=>Array.isArray(m.codes)&&m.codes.includes(data));
  setScanResult(match||null);
  if(match){Alert.alert("Medicine mil gayi",match.name+" • "+(match.strength||"") );}
  else {setNewName("");setNewGeneric("");setNewCompany("");setNewStrength("");Alert.alert("Code database mein nahi","Medicine ki details enter karke is barcode/QR ko save kar sakte hain.");}
 }
 function saveScannedMedicine(){
  if(!newName.trim()){Alert.alert("Naam zaroori hai","Medicine ka naam likhein.");return;}
  const id="custom_"+Date.now();
  const m={id,name:newName.trim(),generic:newGeneric.trim(),company:newCompany.trim(),strength:newStrength.trim(),form:newForm,codes:[scanValue],source:"Store added"};
  setCustom(old=>[...old,m]);setCodes(old=>({...old,[scanValue]:id}));setScanResult(m);
  Alert.alert("Saved","Medicine aur scanned code is device ke catalogue mein save ho gaye.");
 }
 function addCodeToMedicine(){
  if(!scanResult||!scanValue)return;
  setCodes(old=>({...old,[scanValue]:scanResult.id}));
  setCustom(old=>old.map(m=>m.id===scanResult.id?{...m,codes:[...(m.codes||[]),scanValue]}:m));
  Alert.alert("Code saved","Barcode/QR ab is medicine se link ho gaya hai.");
 }
 function saveAccount(){
  if(!holder.trim()||!accountNumber.trim()){Alert.alert("Details mukammal karein","Account title aur number/mobile zaroori hain.");return;}
  if(accountType==="Bank"&&(!bankName.trim()||!iban.trim())){Alert.alert("Bank details","Bank name aur IBAN enter karein.");return;}
  const item={id:"pay_"+Date.now(),type:accountType,holder:holder.trim(),number:accountNumber.trim(),bankName:bankName.trim(),iban:iban.trim(),default:accounts.length===0};
  setAccounts(old=>[...old,item]);setHolder("");setAccountNumber("");setBankName("");setIban("");
  Alert.alert("Saved","Payment account is device par save ho gaya.");
 }
 const field=(value,onChange,placeholder,keyboardType="default")=><TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#82909a" keyboardType={keyboardType} style={s.input}/>;
 const nav=(name,label)=><TouchableOpacity onPress={()=>{setTab(name);setScanLocked(false);}} style={[s.nav,tab===name&&s.navActive]}><Text style={[s.navText,tab===name&&s.navTextActive]}>{label}</Text></TouchableOpacity>;
 return <SafeAreaView style={s.safe}><StatusBar style="light"/><View style={s.header}><Text style={s.logo}>MEDICAL STORE</Text><Text style={s.tag}>Pakistan • Pharmacy Management</Text></View>
 <View style={s.navbar}>{nav("Home","Home")}{nav("Medicines","Medicines")}{nav("Scanner","Scan")}{nav("Payments","Accounts")}</View>
 <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
 {tab==="Home"&&<><View style={s.card}><View style={{flex:1}}><Text style={s.muted}>STORE DASHBOARD</Text>{editingStore?field(store,setStore,"Store name"):<Text style={s.store}>{store}</Text>}</View><TouchableOpacity onPress={()=>setEditingStore(!editingStore)} style={s.editBtn}><Text style={s.green}>{editingStore?"Save":"Edit"}</Text></TouchableOpacity></View>
 <View style={s.stats}><View style={s.stat}><Text style={s.number}>{inventory.length}</Text><Text style={s.muted}>Medicines</Text></View><View style={s.stat}><Text style={s.number}>PKR</Text><Text style={s.muted}>Currency</Text></View><View style={s.stat}><Text style={s.number}>{accounts.length}</Text><Text style={s.muted}>Accounts</Text></View></View>
 <Text style={s.heading}>Quick actions</Text><View style={s.actions}><TouchableOpacity style={s.action} onPress={()=>setTab("Scanner")}><Text style={s.actionIcon}>▦</Text><Text style={s.actionText}>Scan medicine</Text></TouchableOpacity><TouchableOpacity style={s.action} onPress={()=>setTab("Payments")}><Text style={s.actionIcon}>₹</Text><Text style={s.actionText}>Payment accounts</Text></TouchableOpacity></View>
 <Text style={s.heading}>My store inventory</Text>{inventory.length===0?<Text style={s.empty}>Abhi inventory khaali hai. Medicines mein search karke add karein.</Text>:inventory.map(m=><View key={m.id} style={s.row}><View style={{flex:1}}><Text style={s.med}>{m.name} • {m.strength}</Text><Text style={s.muted}>Retail {money(m.retail)} | Wholesale {money(m.wholesale)}</Text></View><TouchableOpacity onPress={()=>setInventory(old=>old.filter(x=>x.id!==m.id))}><Text style={s.remove}>Remove</Text></TouchableOpacity></View>)}</>}
 {tab==="Medicines"&&<><Text style={s.heading}>Medicine catalogue search</Text>{field(query,setQuery,"Medicine, generic ya company ka naam...")}{results.map(m=><View key={m.id} style={s.row}><View style={{flex:1}}><Text style={s.med}>{m.name} • {m.strength}</Text><Text style={s.muted}>{m.generic} • {m.form} • {m.company}</Text></View><TouchableOpacity style={s.plus} onPress={()=>{setPicked(m);setRetail("");setWholesale("");}}><Text style={s.plusText}>+</Text></TouchableOpacity></View>)}{picked&&<View style={s.form}><Text style={s.heading}>Add {picked.name}</Text><Text style={s.muted}>Apni dukaan ke rates PKR mein enter karein.</Text>{field(retail,setRetail,"Retail price (Rs)","decimal-pad")}{field(wholesale,setWholesale,"Wholesale / purchase rate (Rs)","decimal-pad")}<View style={s.actions}><TouchableOpacity onPress={()=>setPicked(null)}><Text style={s.muted}>Cancel</Text></TouchableOpacity><TouchableOpacity onPress={()=>addToInventory(picked)} style={s.save}><Text style={s.saveText}>Add to my store</Text></TouchableOpacity></View></View>}</>}
 {tab==="Scanner"&&<><Text style={s.heading}>QR + Barcode Scanner</Text><Text style={s.muted}>Medicine ke packet ka QR ya barcode camera ke samne rakhein.</Text>{!permission?<Text style={s.empty}>Camera permission check ho rahi hai...</Text>:!permission.granted?<TouchableOpacity style={s.save} onPress={requestPermission}><Text style={s.saveText}>Allow camera access</Text></TouchableOpacity>:<View style={s.cameraBox}><CameraView style={s.camera} facing="back" barcodeScannerSettings={{barcodeTypes:["qr","ean13","ean8","upc_a","upc_e","code128","code39","code93","codabar","itf14","pdf417","aztec","datamatrix"]}} onBarcodeScanned={scanLocked?undefined:(event)=>handleScan(event.data)}/><Text style={s.cameraHint}>Barcode ko frame ke andar rakhein</Text></View>}
 <TouchableOpacity style={s.secondary} onPress={()=>{setScanLocked(false);setScanResult(null);setScanValue("");}}><Text style={s.green}>Scan again / Reset</Text></TouchableOpacity>
 {scanValue!==""&&<View style={s.form}><Text style={s.heading}>Scanned code</Text><Text style={s.med}>{scanValue}</Text>{scanResult?<><Text style={s.med}>{scanResult.name}</Text><Text style={s.muted}>{scanResult.generic} • {scanResult.strength} • {scanResult.company}</Text><TouchableOpacity style={s.save} onPress={addCodeToMedicine}><Text style={s.saveText}>Link scanned code to this medicine</Text></TouchableOpacity><TouchableOpacity style={s.secondary} onPress={()=>{setPicked(scanResult);setTab("Medicines");}}><Text style={s.green}>Add to my inventory</Text></TouchableOpacity></>:<><Text style={s.muted}>New medicine details</Text>{field(newName,setNewName,"Medicine name *")}{field(newGeneric,setNewGeneric,"Generic / formula")}{field(newStrength,setNewStrength,"Strength / pack size")}{field(newCompany,setNewCompany,"Manufacturer / company")}{field(newForm,setNewForm,"Dosage form (Tablet, Syrup...)")}<TouchableOpacity style={s.save} onPress={saveScannedMedicine}><Text style={s.saveText}>Save medicine + barcode</Text></TouchableOpacity></>}</View>}</>}
 {tab==="Payments"&&<><Text style={s.heading}>Retailer payment accounts</Text><Text style={s.muted}>Apne EasyPaisa, JazzCash aur bank details save karein.</Text><Text style={s.label}>Account type</Text><View style={s.typeRow}>{["EasyPaisa","JazzCash","Bank"].map(t=><TouchableOpacity key={t} onPress={()=>setAccountType(t)} style={[s.typeBtn,accountType===t&&s.typeSelected]}><Text style={[s.typeText,accountType===t&&s.typeTextSelected]}>{t}</Text></TouchableOpacity>)}</View>{field(holder,setHolder,"Account holder / title")}{field(accountNumber,setAccountNumber,accountType==="Bank"?"Account number":"Mobile / account number","number-pad")}{accountType==="Bank"&&<>{field(bankName,setBankName,"Bank name")}{field(iban,setIban,"IBAN")}</>}<TouchableOpacity style={s.save} onPress={saveAccount}><Text style={s.saveText}>Save payment account</Text></TouchableOpacity>
 <Text style={s.heading}>Saved accounts ({accounts.length})</Text>{accounts.length===0?<Text style={s.empty}>Abhi koi account save nahi hua.</Text>:accounts.map(a=><View key={a.id} style={s.accountCard}><View style={{flex:1}}><Text style={s.med}>{a.type} {a.default?"• Default":""}</Text><Text style={s.muted}>{a.holder} • {a.number}</Text>{a.type==="Bank"&&<Text style={s.muted}>{a.bankName} • {a.iban}</Text>}</View><View><TouchableOpacity onPress={()=>setAccounts(old=>old.map(x=>({...x,default:x.id===a.id})))}><Text style={s.green}>Set default</Text></TouchableOpacity><TouchableOpacity onPress={()=>Alert.alert("Delete account?","Is account ko delete kar dein?",[{text:"Cancel"},{text:"Delete",style:"destructive",onPress:()=>setAccounts(old=>old.filter(x=>x.id!==a.id))}])}><Text style={s.remove}>Delete</Text></TouchableOpacity></View></View>)}
 <Text style={s.note}>Account details sirf is device ki local storage mein save hoti hain. PIN, OTP ya password kabhi enter na karein. Is version mein automatic bank transfer shamil nahi.</Text></>}
 <Text style={s.note}>Important: abhi catalogue mein sirf 6 sample medicines hain. Yeh mukammal DRAP/Pakistan medicine database nahi hai. Verified national catalogue, cloud sync, batches, stock, billing, customer ledger aur invoices aglay development steps hain. Store prices aap khud enter karte hain; rates invent nahi kiye jate.</Text>
 </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({safe:{flex:1,backgroundColor:"#f3f7f7"},header:{backgroundColor:"#0f766e",padding:18},logo:{fontSize:22,fontWeight:"900",color:"#fff"},tag:{color:"#d1fae5",marginTop:4},navbar:{flexDirection:"row",backgroundColor:"#fff",paddingHorizontal:5},nav:{flex:1,paddingVertical:13,alignItems:"center",borderBottomWidth:2,borderBottomColor:"transparent"},navActive:{borderBottomColor:"#0f766e"},navText:{fontSize:12,color:"#718096",fontWeight:"700"},navTextActive:{color:"#0f766e"},body:{padding:14,paddingBottom:35},card:{backgroundColor:"#fff",padding:15,borderRadius:13,flexDirection:"row",alignItems:"center"},muted:{color:"#718096",fontSize:12,marginTop:4},store:{fontSize:18,fontWeight:"800",color:"#183432",marginTop:5},editBtn:{padding:10},green:{color:"#0f766e",fontWeight:"800"},stats:{flexDirection:"row",gap:9,marginVertical:13},stat:{flex:1,backgroundColor:"#fff",padding:12,borderRadius:11,alignItems:"center"},number:{fontSize:17,color:"#0f766e",fontWeight:"900"},heading:{fontSize:17,fontWeight:"800",color:"#183432",marginTop:17,marginBottom:9},input:{backgroundColor:"#fff",borderWidth:1,borderColor:"#d8e2e2",borderRadius:9,padding:12,color:"#172b2a",marginBottom:9},row:{backgroundColor:"#fff",padding:12,borderRadius:10,marginBottom:8,flexDirection:"row",alignItems:"center",gap:10},med:{fontWeight:"800",color:"#172b2a",fontSize:14},plus:{width:38,height:38,borderRadius:9,backgroundColor:"#0f766e",alignItems:"center",justifyContent:"center"},plusText:{color:"#fff",fontSize:25},form:{backgroundColor:"#e6f4f2",padding:13,borderRadius:11,marginTop:8},actions:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingVertical:8},save:{backgroundColor:"#0f766e",padding:13,borderRadius:9,alignItems:"center",marginVertical:7},saveText:{color:"#fff",fontWeight:"800"},secondary:{backgroundColor:"#e6f4f2",padding:12,borderRadius:9,alignItems:"center",marginVertical:7},empty:{backgroundColor:"#fff",padding:14,borderRadius:10,color:"#718096",marginTop:7},remove:{color:"#c2410c",fontWeight:"700",marginTop:8},note:{fontSize:11,color:"#718096",lineHeight:17,marginTop:18},action:{flex:1,backgroundColor:"#fff",padding:15,borderRadius:11,alignItems:"center"},actionIcon:{fontSize:26,color:"#0f766e",fontWeight:"900"},actionText:{fontSize:12,color:"#183432",fontWeight:"700",marginTop:5},cameraBox:{height:330,borderRadius:14,overflow:"hidden",backgroundColor:"#111",marginTop:12},camera:{flex:1},cameraHint:{position:"absolute",bottom:12,alignSelf:"center",color:"#fff",backgroundColor:"#0009",padding:8,borderRadius:8},typeRow:{flexDirection:"row",gap:7,marginVertical:10},typeBtn:{flex:1,padding:11,backgroundColor:"#fff",borderRadius:9,alignItems:"center",borderWidth:1,borderColor:"#d8e2e2"},typeSelected:{backgroundColor:"#0f766e",borderColor:"#0f766e"},typeText:{color:"#53616b",fontSize:12,fontWeight:"700"},typeTextSelected:{color:"#fff"},label:{color:"#53616b",fontWeight:"700",marginTop:12},accountCard:{backgroundColor:"#fff",padding:13,borderRadius:10,marginTop:8,flexDirection:"row",alignItems:"center",gap:10}});

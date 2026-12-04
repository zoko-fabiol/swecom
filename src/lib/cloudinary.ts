import {addDoc,collection,serverTimestamp} from 'firebase/firestore';
import {db} from './firebase';
export type CloudinaryProfile={id:string;name:string;cloudName:string;uploadPreset:string;folder:string;enabled:boolean};
export type UploadedMedia={url:string;secure_url:string;public_id:string;resource_type:string;format:string;width:number;height:number;bytes:number;original_filename?:string};
export async function uploadToCloudinary(file:File,profile:CloudinaryProfile,onProgress?:(percent:number)=>void):Promise<UploadedMedia>{
 if(!profile.cloudName||!profile.uploadPreset)throw new Error('Renseignez le Cloud Name et l’Upload Preset unsigned.');
 const endpoint=`https://api.cloudinary.com/v1_1/${encodeURIComponent(profile.cloudName)}/auto/upload`;
 const body=new FormData();body.append('file',file);body.append('upload_preset',profile.uploadPreset);if(profile.folder)body.append('folder',profile.folder);
 const result=await new Promise<UploadedMedia>((resolve,reject)=>{const xhr=new XMLHttpRequest();xhr.open('POST',endpoint);xhr.upload.onprogress=e=>{if(e.lengthComputable)onProgress?.(Math.round(e.loaded/e.total*100));};xhr.onload=()=>{let data:any={};try{data=JSON.parse(xhr.responseText);}catch{}if(xhr.status>=200&&xhr.status<300)resolve(data as UploadedMedia);else reject(new Error(data?.error?.message||`Cloudinary a répondu avec le statut ${xhr.status}.`));};xhr.onerror=()=>reject(new Error('Erreur réseau pendant le téléversement Cloudinary.'));xhr.send(body);});
 if(db){await addDoc(collection(db,'mediaAssets'),{url:result.secure_url,publicId:result.public_id,resourceType:result.resource_type,format:result.format,width:result.width,height:result.height,bytes:result.bytes,originalFilename:result.original_filename||file.name,cloudName:profile.cloudName,profileId:profile.id,createdAt:serverTimestamp()});}
 return result;
}

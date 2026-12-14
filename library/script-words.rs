// Offline script-name candidate search. Input file contains program ID + name64
// pairs followed by three word lists. Empty lines divide the four sections.
use std::{fs,env};
fn mix(mut x:u64)->u64{
 x^=x>>33;x=x.wrapping_mul(0xff51afd7ed558ccd);
 x^=x>>33;x=x.wrapping_mul(0xc4ceb9fe1a85ec53);x^(x>>33)
}
fn name64(s:&str)->u64{
 let (mut a,mut b)=(0u64,0u64);
 let (c,d)=(0x87c37b91114253d5,0x4cf5ad432745937f);
 for part in s.as_bytes().chunks(16){
  let mut buf=[0;16];buf[..part.len()].copy_from_slice(part);
  let x=u64::from_le_bytes(buf[0..8].try_into().unwrap());
  let y=u64::from_le_bytes(buf[8..16].try_into().unwrap());
  a^=x.wrapping_mul(c).rotate_left(31).wrapping_mul(d);
  if part.len()==16{a=a.rotate_left(27).wrapping_add(b).wrapping_mul(5).wrapping_add(0x52dce729)}
  b^=y.wrapping_mul(d).rotate_left(33).wrapping_mul(c);
  if part.len()==16{b=b.rotate_left(31).wrapping_add(a).wrapping_mul(5).wrapping_add(0x38495ab5)}
 }
 a^=s.len() as u64;b^=s.len() as u64;a=a.wrapping_add(b);b=b.wrapping_add(a);
 mix(a).wrapping_add(mix(b))
}
fn inverse(k:u32)->u32{let mut x=1u32;for _ in 0..5{x=x.wrapping_mul(2u32.wrapping_sub(k.wrapping_mul(x)))}x}
fn fw(mut x:u32,s:&str)->u32{for b in s.bytes(){x=x.wrapping_add(b as u32).wrapping_mul(1025);x^=x>>6}x}
fn rev(mut x:u32,s:&str)->u32{for b in s.bytes().rev(){x^=x>>6;x^=x>>12;x^=x>>24;x=x.wrapping_mul(inverse(1025)).wrapping_sub(b as u32)}x}
fn undo(x:u32)->u32{let h=x.wrapping_mul(inverse(32769));(h^h>>11^h>>22).wrapping_mul(inverse(9))}
fn main(){
 assert_eq!(name64("clubgetevidence"),0x462099146a801b58);
 assert_eq!(fw(0,"clubgetevidence"),undo(0x8035bc3a));
 let input=fs::read_to_string(env::args().nth(1).unwrap()).unwrap();
 let blocks:Vec<_>=input.trim().split("\n\n").collect();
 let ids:Vec<_>=blocks[0].lines().map(|s|(u32::from_str_radix(&s[..8],16).unwrap(),u64::from_str_radix(&s[9..],16).unwrap())).collect();
 let parts=|n:usize|std::iter::once("").chain(blocks[n].lines()).collect::<Vec<_>>();
 let first=parts(1);let second=parts(2);let suffix=parts(3);
 let len=(ids.len()*suffix.len()*2).next_power_of_two();let mask=len-1;
 let mut slots=vec![0u64;len];let mut count=0;
 for (i,(id,_)) in ids.iter().enumerate(){
  for (j,s) in suffix.iter().enumerate(){
   let k=rev(undo(*id),s);let mut p=k as usize&mask;
   while slots[p]!=0 {p=(p+1)&mask}
   slots[p]=((k as u64)<<32)|((i*suffix.len()+j+1) as u64);
  }
 }
 for x in first.iter(){let h=fw(0,x);
  for y in second.iter(){
   let k=fw(h,y);let mut p=k as usize&mask;
   while slots[p]!=0{
    if (slots[p]>>32)as u32==k{
     let n=(slots[p]as u32-1)as usize;let z=suffix[n%suffix.len()];
     let (id,key)=ids[n/suffix.len()];let word=format!("{x}{y}{z}");
     count+=1;if name64(&word)==key{println!("{id:08x},{word},{key:016x},{x} + {y} + {z}")}
    }
    p=(p+1)&mask
   }
  }
 }
 eprintln!("{} x {} x {} candidates, {count} short hash matches",first.len(),second.len(),suffix.len());
}

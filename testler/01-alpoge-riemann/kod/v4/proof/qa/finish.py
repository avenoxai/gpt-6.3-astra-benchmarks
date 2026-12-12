from pathlib import Path
s=Path('draft.metal').read_text().replace('float ring=abs(r-(t+.025)*812.);','''float radius=(t+.025)*812.;
 float ring=abs(r-radius);
 float angular=atan2(p.y,p.x);
 float2 arcCoord=float2(cos(angular),sin(angular));
 float shockN=fbm(rot(arcCoord,.29*t)*14.+.0018*p+float2(r*.027,r*.0084));
 float edgeR=abs(r-radius+8.3+18.7*shockN);
 c+=AU*(.09+pow(shockN,4.f)*5.)*exp(-edgeR*.094)+float3(1.,.548,.16)*pow(shockN,5.f)*7.*exp(-edgeR*.43);
 c+=float3(1.,.68,.26)*exp(-ring*.75)*2.5*pow(shockN,1.2);
 c+=AU*.3*pow(1.-shockN,3.f)*exp(-abs(r-radius-36.)*.14);''').replace('if(i>3 && view(center,t).z<1.75 && t<.26){spot.z=-1.;}', 'if(i>3){float nearFade=smoothstep(1.35,2.35,view(center,t).z)+smoothstep(.26,.48,t);spot=mix(view(center,t),spot,min(1.f,nearFade));}').replace("1.16+float3(1.03+2.94*s,.92-3.85*s,1.64+2.3*s)", "1.16+float3(1.03+2.94*s,.92-3.85*s+.47*(1.-smoothstep(-.10,.0,t-.14)),1.64+2.3*s)").replace("float r=(.84+7.32*rnd(i+91))*(.5+2.3*(1.-exp(-t*4.1)));","float r=(.84+7.32*rnd(i+91))*(kind==1?(.5+2.3*(1.-exp(-t*4.1))):(.84+2.32*t));")
s=s.replace(".56+2.36*pow(rnd(l+507),5.)",".61+2.4*pow(rnd(l+507),5.)")
s=s.replace("float size=clamp(88./p.z,5.,68.);","float size=clamp(108./p.z,5.,72.);")
s=s.replace("1.38+float3(-.25-8.64*s,-.36+6.14*s,1.052+3.5*s)","1.38+float3(-.19-8.64*s,-.42+6.14*s,1.052+3.5*s)")
Path("proof.metal").write_text(s)

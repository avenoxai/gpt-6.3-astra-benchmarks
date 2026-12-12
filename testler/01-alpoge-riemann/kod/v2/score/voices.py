from pathlib import Path
code=Path('epic.py').read_text()
code=code.replace('1.17*vox1+1.05*vox2+.99*horns+violins+.95*pulse','2.07*vox1+1.65*vox2+.87*horns+.89*violins+1.06*pulse')
code=code.replace('vox1*.57+vox2*.52+horns*.27+violins*.34','vox1*.57+vox2*.57+horns*.22+violins*.29').replace('vox1*.29+horns*.26','vox1*.29+horns*.16')
code=code.replace('+.88*kit+.81*hits+.84*air+1.12*bed+.91*low*p+1.04*space*(.57+.43*p)','+1.17*kit+.94*hits+.83*air+1.21*bed+.87*low*p+.85*space*(.43+.57*p)')
code=code.replace('mix=np.tanh(mix*.81)','mix=np.tanh(mix*.54)')
code=code.replace('    for a,k,d in mel:long(q+a,k,d,.196 if i<4 else .235)','''    for a,k,d in mel:
        long(q+a,k,d,.199 if i<4 else .232)
        # Doubled choral line an octave down on the tenor side.
        for pos in [-.59,.59]:
            note(vox1,'tom',q+a-.12,k-24,d+.44,.087,pos,r.uniform(-.095,.095),.023,.028,.15)
        if a==0 and i in (0,4,6,8):
            chant(q+a,k-12,.29)''')
code=code.replace('    if i in (1,3,5,7):','''    if i in (0,2,4,6,8):
        for j in [0,6,11]:
            drum(kit,q+j,'Snare',.77,.71,.32)
    if i in (1,3,5,7):''')
code=code.replace('4.53,.92,4.61,.04','4.53,.85,4.61,.04').replace("4.8,1.22","4.8,1.18").replace('0,.88,3.19,.81','0,1.12,3.19,.95')
code=code.replace("wavfile.write('hero.wav'","wavfile.write('choir.wav'")
Path('choir.py').write_text(code)

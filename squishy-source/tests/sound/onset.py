# Is the start of each burst hard enough: peak within 10 ms of the attack, compared with the floor 60 ms before and the peak 300 ms after
import sys; sys.path.insert(0,'/home/user/scripts'); from clicks import *
hp=S.butter(4,400,'high',fs=sr,output='sos'); r=S.sosfilt(hp,load('/home/user/ref/ref.wav')); h=S.sosfilt(hp,load(sys.argv[1]))
for n,y,ts in (('ref',r,[2.62,4.43,5.19,5.85,6.62]),('new',h,[1.4,2.25,3.1,3.95,4.8,5.65,6.5])):
    o=[]
    for t in ts:
        e=np.array([abs(y[int((t+k*.005)*sr):int((t+(k+1)*.005)*sr)]).max() for k in range(70)]); i=int(np.argmax(e>.5)); o.append('%.2f after %.2f, max %.2f'%(e[i:i+2].max(),np.median(e[max(0,i-8):i]) if i else 0,e.max()))
    print(n,' | '.join(o))

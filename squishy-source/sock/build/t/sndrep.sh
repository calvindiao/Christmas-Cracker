# sndrep.sh <sock tag> > 报告：袜子和姜饼人的声音数据并排
cd /home/user; q(){ python3 -W ignore "$@" 2>&1 | grep -v Warning; }
echo "## 总体（均值±标准差，3 次录音；video = 真实视频）"; q scripts/agg.py $1 g
echo "## 每一下的包络和间隙"; q scripts/m2.py "ref/ref.wav" "o/m_$1_ref_*.wav" "o/m_g_ref_*.wav"
echo "## 频带"; q scripts/m4.py bands "o/m_$1_ref_*.wav" "o/m_g_ref_*.wav"
echo "## 连续揉 26 秒"; q scripts/m6.py "o/m_$1_pace_*.wav" "o/m_g_pace_*.wav"
echo "## 轻点"; q scripts/tapm.py o/m_$1_taps_1.wav o/m_g_taps_1.wav
echo "## 录音日志（峰值、削顶、每帧毫秒）"; grep -h peak /tmp/multi_*.log | sed 's/\[.*//'

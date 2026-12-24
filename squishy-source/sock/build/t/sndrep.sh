# sndrep.sh <sock tag> > report: sound data of the stocking and the gingerbread man side by side
cd /home/user; q(){ python3 -W ignore "$@" 2>&1 | grep -v Warning; }
echo "## Overall (mean ± standard deviation, 3 recordings; video = real video)"; q scripts/agg.py $1 g
echo "## Envelope and gaps of each burst"; q scripts/m2.py "ref/ref.wav" "o/m_$1_ref_*.wav" "o/m_g_ref_*.wav"
echo "## Frequency bands"; q scripts/m4.py bands "o/m_$1_ref_*.wav" "o/m_g_ref_*.wav"
echo "## 26 seconds of steady kneading"; q scripts/m6.py "o/m_$1_pace_*.wav" "o/m_g_pace_*.wav"
echo "## Light taps"; q scripts/tapm.py o/m_$1_taps_1.wav o/m_g_taps_1.wav
echo "## Recording log (peak, clipping, ms per frame)"; grep -h peak /tmp/multi_*.log | sed 's/\[.*//'

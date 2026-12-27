import { useEffect, useRef, useState } from 'react';
import { Animated, FlatList, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

// Bilgisayarının yerel IP adresini yaz
const SUNUCU = 'http://192.168.1.10:3000/sohbet';

// Nefes alır, göz kırpar; düşünürken hızlı hızlı zıplar
function Yuz({ dusunuyor }) {
  const hareket = useRef(new Animated.Value(0)).current;
  const goz = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const sure = dusunuyor ? 300 : 1600;
    const git = (toValue) => Animated.timing(hareket, { toValue, duration: sure, useNativeDriver: true });
    const dongu = Animated.loop(Animated.sequence([git(1), git(0)]));
    dongu.start();
    return () => dongu.stop();
  }, [dusunuyor]);

  useEffect(() => {
    const kirp = (toValue) => Animated.timing(goz, { toValue, duration: 90, useNativeDriver: true });
    const dongu = Animated.loop(Animated.sequence([Animated.delay(2800), kirp(0.1), kirp(1)]));
    dongu.start();
    return () => dongu.stop();
  }, []);

  const y = hareket.interpolate({ inputRange: [0, 1], outputRange: [0, dusunuyor ? -16 : -6] });
  const boyut = hareket.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] });

  return (
    <Animated.View style={[s.yuz, { transform: [{ translateY: y }, { scale: boyut }] }]}>
      {[0, 1].map((i) => (
        <Animated.View key={i} style={[s.goz, { transform: [{ scaleY: goz }] }]} />
      ))}
    </Animated.View>
  );
}

export default function App() {
  const [mesajlar, setMesajlar] = useState([]);
  const [metin, setMetin] = useState('');
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState('');
  const liste = useRef(null);

  async function gonder() {
    const soru = metin.trim();
    if (!soru || bekliyor) return;
    const yeni = [...mesajlar, { role: 'user', content: soru }];
    setMesajlar(yeni);
    setMetin('');
    setHata('');
    setBekliyor(true);
    try {
      const r = await fetch(SUNUCU, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mesajlar: yeni }),
      });
      const veri = await r.json();
      if (!r.ok) throw new Error(veri.hata);
      setMesajlar([...yeni, { role: 'assistant', content: veri.cevap }]);
    } catch (e) {
      setMesajlar(mesajlar);
      setMetin(soru);
      setHata('Cevap alınamadı: ' + e.message);
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.ekran}>
        <KeyboardAvoidingView style={s.dolu} behavior="padding">
          <Text style={s.baslik}>Nova</Text>
          <Yuz dusunuyor={bekliyor} />
          <FlatList
            ref={liste}
            data={mesajlar}
            keyExtractor={(_, i) => String(i)}
            contentContainerStyle={s.liste}
            onContentSizeChange={() => liste.current?.scrollToEnd()}
            ListEmptyComponent={<Text style={s.bos}>Ne merak ediyorsun?</Text>}
            renderItem={({ item }) => (
              <Text selectable style={[s.mesaj, item.role === 'user' ? s.ben : s.nova]}>
                {item.content}
              </Text>
            )}
          />
          {bekliyor && <Text style={s.durum}>Nova yazıyor…</Text>}
          {!!hata && <Text style={s.durum}>{hata}</Text>}
          <View style={s.alt}>
            <TextInput style={s.girdi} value={metin} onChangeText={setMetin}
              placeholder="Mesaj yaz" placeholderTextColor="#6b6f8a" multiline />
            <Pressable style={s.dugme} onPress={gonder} disabled={bekliyor}>
              <Text style={s.dugmeYazi}>Gönder</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: '#EEF0FF' },
  dolu: { flex: 1 },
  baslik: { fontSize: 34, fontWeight: '900', color: '#2B2D77', padding: 20 },
  yuz: { alignSelf: 'center', width: 110, height: 110, borderRadius: 55, backgroundColor: '#2B2D77',
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 18, marginTop: 8, marginBottom: 16 },
  goz: { width: 16, height: 26, borderRadius: 8, backgroundColor: '#FFD84D' },
  liste: { paddingHorizontal: 20, gap: 14 },
  bos: { fontSize: 22, color: '#2B2D77' },
  mesaj: { fontSize: 17, lineHeight: 25, color: '#171833' },
  ben: { alignSelf: 'flex-end', backgroundColor: '#FFD84D', padding: 12, borderRadius: 18, maxWidth: '85%' },
  nova: { alignSelf: 'flex-start' },
  durum: { paddingHorizontal: 20, paddingTop: 8, color: '#2B2D77' },
  alt: { flexDirection: 'row', gap: 10, padding: 14, alignItems: 'flex-end' },
  girdi: { flex: 1, backgroundColor: '#fff', color: '#171833', borderRadius: 16, padding: 14, fontSize: 17, maxHeight: 120 },
  dugme: { backgroundColor: '#2B2D77', borderRadius: 16, padding: 16 },
  dugmeYazi: { color: '#fff', fontWeight: '700' },
});

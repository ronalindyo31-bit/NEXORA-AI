import { useEffect, useRef, useState } from 'react';
import { Animated, FlatList, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

// Bu iki değeri kendine göre değiştir
const SUNUCU = 'http://192.168.1.10:3000/sohbet';
const WEB_CLIENT_ID = 'BURAYA.apps.googleusercontent.com';

GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });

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

function Dugme({ yazi, onPress, stil }) {
  return (
    <Pressable style={[s.dugme, stil]} onPress={onPress} accessibilityRole="button">
      <Text style={s.yazi}>{yazi}</Text>
    </Pressable>
  );
}

function Uygulama() {
  const [kisi, setKisi] = useState(null);
  const [sohbetler, setSohbetler] = useState([]);
  const [aktif, setAktif] = useState(null);
  const [metin, setMetin] = useState('');
  const [arama, setArama] = useState('');
  const [menu, setMenu] = useState(false);
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState('');
  const liste = useRef(null);
  const mesajlar = sohbetler.find((c) => c.id === aktif)?.mesajlar ?? [];

  useEffect(() => {
    GoogleSignin.signInSilently()
      .then((r) => r.type === 'success' && setKisi(r.data.user))
      .catch(() => {});
  }, []);

  async function girisYap() {
    setHata('');
    try {
      await GoogleSignin.hasPlayServices();
      const r = await GoogleSignin.signIn();
      if (r.type === 'success') setKisi(r.data.user);
    } catch (e) {
      setHata('Giriş yapılamadı: ' + e.message);
    }
  }

  async function cikisYap() {
    await GoogleSignin.signOut();
    setKisi(null); setSohbetler([]); setAktif(null); setMenu(false);
  }

  function ac(id) {
    setAktif(id); setMenu(false); setHata('');
  }

  async function gonder() {
    const soru = metin.trim();
    if (!soru || bekliyor) return;
    const id = aktif ?? Date.now();
    const yeni = [...mesajlar, { role: 'user', content: soru }];
    const kaydet = (m) => setSohbetler((hepsi) => [
      { id, baslik: m[0]?.content.slice(0, 30) || soru.slice(0, 30), mesajlar: m },
      ...hepsi.filter((c) => c.id !== id),
    ]);
    kaydet(yeni); setAktif(id); setMetin(''); setHata(''); setBekliyor(true);
    try {
      const oturum = await GoogleSignin.signInSilently();
      if (oturum.type !== 'success') throw new Error('Tekrar giriş yap');
      const r = await fetch(SUNUCU, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + oturum.data.idToken },
        body: JSON.stringify({ mesajlar: yeni }),
      });
      const veri = await r.json();
      if (!r.ok) throw new Error(veri.hata);
      kaydet([...yeni, { role: 'assistant', content: veri.cevap }]);
    } catch (e) {
      kaydet(mesajlar); setMetin(soru);
      setHata('Cevap alınamadı: ' + e.message);
    } finally {
      setBekliyor(false);
    }
  }

  if (!kisi) {
    return (
      <View style={s.giris}>
        <Yuz dusunuyor={false} />
        <Text style={s.buyuk}>NEXORA AI</Text>
        <Text style={s.soluk}>Sohbete başlamak için oturum aç.</Text>
        <Dugme yazi="Google ile devam et" onPress={girisYap} />
        {!!hata && <Text style={s.soluk}>{hata}</Text>}
      </View>
    );
  }

  const bulunan = sohbetler.filter((c) => c.baslik.toLocaleLowerCase('tr').includes(arama.toLocaleLowerCase('tr')));

  return (
    <KeyboardAvoidingView style={s.dolu} behavior="padding">
      <View style={s.ust}>
        <Dugme yazi="☰" onPress={() => setMenu(true)} />
        <Dugme yazi="Yeni sohbet" onPress={() => ac(null)} />
      </View>
      <Yuz dusunuyor={bekliyor} />
      <FlatList
        ref={liste}
        data={mesajlar}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={s.liste}
        onContentSizeChange={() => liste.current?.scrollToEnd()}
        ListEmptyComponent={<Text style={s.bos}>Ne merak ediyorsun?</Text>}
        renderItem={({ item }) => (
          <Text selectable style={[s.mesaj, item.role === 'user' && s.ben]}>{item.content}</Text>
        )}
      />
      {bekliyor && <Text style={s.soluk}>NEXORA yazıyor…</Text>}
      {!!hata && <Text style={s.soluk}>{hata}</Text>}
      <View style={s.alt}>
        <TextInput style={s.girdi} value={metin} onChangeText={setMetin} multiline
          placeholder="NEXORA’ya yaz" placeholderTextColor="#8b8b96" />
        <Dugme yazi="↑" onPress={gonder} stil={s.mor} />
      </View>

      {menu && (
        <View style={s.perde}>
          <View style={s.cekmece}>
            <Text style={s.buyuk}>NEXORA AI</Text>
            <TextInput style={s.ara} value={arama} onChangeText={setArama}
              placeholder="Sohbet ara" placeholderTextColor="#8b8b96" />
            <ScrollView>
              {bulunan.map((c) => (
                <Pressable key={c.id} onPress={() => ac(c.id)} style={[s.satir, c.id === aktif && s.secili]}>
                  <Text style={s.yazi} numberOfLines={1}>{c.baslik}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Dugme yazi="Yeni sohbet" onPress={() => ac(null)} stil={s.mor} />
            <Dugme yazi={'Çıkış yap (' + (kisi.name || kisi.email) + ')'} onPress={cikisYap} />
          </View>
          <Pressable style={s.dolu} onPress={() => setMenu(false)} accessibilityLabel="Menüyü kapat" />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.ekran}>
        <Uygulama />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: '#000' },
  dolu: { flex: 1 },
  giris: { flex: 1, justifyContent: 'center', padding: 28, gap: 16 },
  ust: { flexDirection: 'row', justifyContent: 'space-between', padding: 14 },
  buyuk: { color: '#fff', fontSize: 28, fontWeight: '800', textAlign: 'center' },
  soluk: { color: '#a5a5b0', textAlign: 'center', padding: 6 },
  yazi: { color: '#fff', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  dugme: { backgroundColor: '#222228', borderRadius: 28, paddingVertical: 14, paddingHorizontal: 20 },
  mor: { backgroundColor: '#7C5CFF' },
  yuz: { alignSelf: 'center', width: 110, height: 110, borderRadius: 55, backgroundColor: '#6D4AFF',
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 18, marginTop: 8, marginBottom: 16 },
  goz: { width: 16, height: 26, borderRadius: 8, backgroundColor: '#FFFFFF' },
  liste: { paddingHorizontal: 20, gap: 16 },
  bos: { color: '#fff', fontSize: 20, textAlign: 'center' },
  mesaj: { color: '#fff', fontSize: 17, lineHeight: 25, alignSelf: 'flex-start' },
  ben: { alignSelf: 'flex-end', backgroundColor: '#2A1F5C', padding: 12, borderRadius: 22, maxWidth: '85%' },
  alt: { flexDirection: 'row', gap: 10, padding: 14, alignItems: 'flex-end' },
  girdi: { flex: 1, backgroundColor: '#222228', color: '#fff', borderRadius: 26, paddingHorizontal: 18, paddingVertical: 12, fontSize: 17, maxHeight: 120 },
  perde: { ...StyleSheet.absoluteFill, flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.6)' },
  cekmece: { width: '80%', backgroundColor: '#17171C', padding: 16, gap: 12 },
  ara: { backgroundColor: '#222228', color: '#fff', borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10 },
  satir: { padding: 14, borderRadius: 12 },
  secili: { backgroundColor: '#33333B' },
});

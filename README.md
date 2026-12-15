# Okul Kayıt Sistemi

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-blue)](https://iemiragrbas.github.io/okul-kayit-sistemi/)

Tarayıcı tabanlı, sunucusuz çalışan bir okul yönetim uygulaması. Öğrenci kayıtlarından haftalık ders programına, not ve devamsızlık takibinden raporlamaya kadar temel okul işlerini tek ekranda toplar.

**Canlı demo:** https://iemiragrbas.github.io/okul-kayit-sistemi/

> Veriler `localStorage` üzerinde saklanır. Uygulama GitHub Pages üzerinde doğrudan çalışır; kurulum veya sunucu gerekmez.

## Özellikler

- **Öğrenci yönetimi:** ekleme, düzenleme, silme; ad/soyad/numara/veli araması, sınıf filtresi ve sütuna göre sıralama.
- **Sınıf yönetimi:** seviye + şube, danışman öğretmen, derslik ve öğrenci sayısı.
- **Ders yönetimi:** ders kodu, haftalık saat ve renk; atama/planlama sayıları.
- **Öğretmen yönetimi:** kadro bilgileri, branş, iletişim ve haftalık ders yükü.
- **Ders atamaları:** öğretmen + sınıf + ders + haftalık saat eşleştirmesi; çakışma ve fazla planlama uyarıları.
- **Haftalık ders programı:** sınıf ve öğretmen görünümü, hücreye tıklayarak ders ekleme, öğretmen çakışma kontrolü.
- **Program indirme:** CSV indirme ve yazdırma/PDF çıktısı.
- **Not takibi:** ders bazlı 1. yazılı, 2. yazılı, sözlü ve proje notları; ağırlıklı ortalama ve Geçti/Kaldı durumu.
- **Devamsızlık:** günlük yoklama (Var/Yok/Geç/İzinli), açıklama ve genel devam oranı.
- **Raporlar:** sınıf listesi, not raporu ve tarih aralıklı devamsızlık raporu; CSV ve yazdırma/PDF.
- **Yedekleme:** JSON yedek indirme, geri yükleme, örnek veri yükleme ve tüm verileri sıfırlama.
- **Eski kayıt aktarımı:** önceki sürümün `studentRegistry.students` kayıtları ilk açılışta otomatik olarak yeni yapıya taşınır.

## Kullanım

Uygulamayı açtıktan sonra önerilen sıra:

1. **Ayarlar → Örnek Verileri Yükle** ile sistemi tanıyın (mevcut verilerin üzerine yazar).
2. Kendi verinizle kullanacaksanız önce **Sınıflar**, **Dersler** ve **Öğretmenler** oluşturun.
3. **Öğretmenler → Ders Atamaları** bölümünde sınıf-ders-öğretmen eşleştirmelerini yapın.
4. **Öğrenciler** ekleyin; **Ders Programı** ekranından haftalık planı doldurun.
5. **Notlar** ve **Devamsızlık** ekranlarından kayıt girin.
6. **Raporlar** ekranından CSV/PDF çıktısı alın.
7. Düzenli olarak **Ayarlar → JSON Yedek İndir** ile yedek alın.

## Yerelde çalıştırma

ES modülleri nedeniyle dosyayı çift tıklayarak açmak yerine basit bir HTTP sunucusu kullanın:

```powershell
python -m http.server 8080
```

Ardından `http://localhost:8080` adresini açın. Alternatif olarak:

```powershell
npx serve .
```

## Doğrulama

Sözdizimi kontrolü (bağımlılık gerektirmez):

```powershell
npm run check
```

## Teknolojiler

- HTML5 + CSS3
- Vanilla JavaScript (ES modülleri)
- Bootstrap 5.3 ve Bootstrap Icons
- Tarayıcı `localStorage`

## Klasör yapısı

```text
index.html
css/style.css
js/
  app.js          # yönlendirme ve uygulama kabuğu
  db.js           # localStorage, şema, eski veri aktarımı
  store.js        # veri erişimi ve hesaplamalar
  utils.js        # yardımcılar (tarih, CSV, yazdırma, bildirim)
  ui.js           # ortak arayüz parçaları
  demo.js         # örnek okul verisi
  modules/        # panel ve modül ekranları
```

## Notlar ve sınırlar

- Uygulamada **giriş/şifre doğrulaması yoktur**. Kullanıcılar ekranı yalnızca görev bilgisini tutar. Ortak kullanılan bilgisayarlarda veri gizliliğine dikkat edin.
- Veriler tarayıcıya özeldir; farklı tarayıcı veya cihazlarda görünmez. Cihaz değiştirirken JSON yedeği kullanın.
- Tarayıcı verileri temizlenirse `localStorage` kayıtları da silinir.
- Rapor ve program çıktıları tarayıcının yazdırma penceresi üzerinden PDF'e kaydedilebilir.

## Lisans

Bu proje **MIT Lisansı** ile lisanslanmıştır. Lisansın tam metni için [LICENSE](LICENSE) dosyasına bakın.

Copyright (c) 2026 iemiragrbas

MIT Lisansı; kodu kullanma, kopyalama, değiştirme, birleştirme, yayımlama, dağıtma, alt lisanslama ve satma haklarını verir. Tek koşul, telif hakkı bildirimi ve lisans metninin kopyalarda korunmasıdır. Yazılım, lisans metninde belirtildiği üzere garanti olmaksızın sunulur.

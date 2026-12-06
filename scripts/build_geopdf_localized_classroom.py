"""Create printable MapNero classroom worksheets and localized practice ZIPs."""

from copy import copy
from xml.sax.saxutils import escape

from reportlab import rl_config
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from build_geopdf_practice_pack import DOWNLOADS, write_pack

SITE = "https://www.mapnero.com"
FILES = (
    "mapnero-practice-map.pdf",
    "mapnero-practice-map-plain.pdf",
    "mapnero-practice-track.gpx",
)
COPY = {
    "fr": {
        "title": "Exercice GeoPDF en classe",
        "intro": "Comparez deux PDF de la même carte fictive. Relevez les coordonnées de deux points, puis rouvrez la carte sans connexion.",
        "files": ("Télécharger le GeoPDF", "Télécharger le PDF simple"),
        "steps": (
            ("Comparez les deux PDF", "Ouvrez les fichiers dans un lecteur PDF. Repérez le quadrillage sur chaque carte. Le quadrillage suffit-il à reconnaître le PDF qui contient le géoréférencement ?"),
            ("Importez le GeoPDF et vérifiez deux points", "Ouvrez le GeoPDF dans MapNero Free sur iPhone, iPad ou Android. Notez la latitude et la longitude des points A et C en degrés décimaux (WGS 84)."),
            ("Rouvrez la carte sans connexion", "Activez le mode avion et coupez le Wi-Fi. Fermez la carte, rouvrez-la depuis la bibliothèque, puis vérifiez les mêmes points."),
        ),
        "columns": ("Point", "Latitude (°N)", "Longitude (°E)"),
        "reflection": "Quels détails sont encore visibles sans connexion ?",
        "note": "La carte et le tracé sont fictifs. Votre position GPS peut se trouver hors de la carte. Les repères de la carte sont en anglais.",
        "answers": "Voir les coordonnées de référence",
        "guide": "Voir les étapes d’importation",
        "download": "Télécharger MapNero Free",
        "start_file": "LISEZ-MOI.txt",
        "unzip": "Décompressez le ZIP et ouvrez la fiche PDF. Le tracé GPX facultatif relie les points A, B et C.",
    },
    "es": {
        "title": "Práctica de GeoPDF en clase",
        "intro": "Compara dos PDF del mismo mapa ficticio. Localiza dos puntos y comprueba si puedes volver a abrir el mapa sin internet.",
        "files": ("Descargar GeoPDF", "Descargar PDF sin georreferencia"),
        "steps": (
            ("Compara los dos PDF", "Ábrelos en un lector de PDF y busca la cuadrícula impresa. ¿Puedes saber solo por la cuadrícula cuál contiene la referencia geográfica?"),
            ("Importa el GeoPDF y comprueba dos puntos", "Abre el GeoPDF en MapNero Free para iPhone o Android. Localiza A y C en el mapa y anota en la tabla su latitud y longitud en grados decimales (WGS 84)."),
            ("Vuelve a abrirlo sin internet", "Activa el modo avión y comprueba que el wifi esté apagado. Cierra el mapa, vuelve a abrirlo desde la biblioteca y revisa los mismos puntos."),
        ),
        "columns": ("Punto", "Latitud (°N)", "Longitud (°E)"),
        "reflection": "¿Qué detalles del mapa pudiste seguir viendo sin internet?",
        "note": "La isla y el recorrido son ficticios. Utiliza los archivos para practicar. Es normal que tu posición GPS quede fuera del mapa.",
        "answers": "Ver las coordenadas de referencia",
        "guide": "Consultar los pasos de importación",
        "download": "Descargar MapNero Free",
        "start_file": "LEEME.txt",
        "unzip": "Extrae el ZIP y abre la ficha de clase en PDF. El archivo GPX es opcional y une los puntos A, B y C.",
    },
    "id": {
        "title": "Latihan GeoPDF di kelas",
        "intro": "Bandingkan dua file PDF dari peta fiktif yang sama. Temukan dua titik, lalu periksa apakah peta bisa dibuka kembali tanpa internet.",
        "files": ("Unduh GeoPDF", "Unduh PDF tanpa referensi geografis"),
        "steps": (
            ("Bandingkan kedua PDF", "Buka keduanya di pembaca PDF. Temukan kisi koordinat yang tercetak. Bisakah Anda menentukan file mana yang menyimpan referensi geografis hanya dari kisi itu?"),
            ("Impor GeoPDF dan periksa dua titik", "Buka GeoPDF di MapNero Free untuk iPhone atau Android. Temukan A dan C, lalu catat lintang dan bujurnya dalam derajat desimal (WGS 84) pada tabel."),
            ("Buka kembali peta tanpa internet", "Aktifkan mode pesawat dan pastikan Wi-Fi mati. Tutup peta, buka kembali dari Library, lalu periksa titik yang sama."),
        ),
        "columns": ("Titik", "Lintang (°LU)", "Bujur (°BT)"),
        "reflection": "Detail peta apa yang masih terlihat tanpa internet?",
        "note": "Pulau dan jejak ini fiktif. Gunakan file untuk latihan. Posisi GPS Anda biasanya berada di luar cakupan peta contoh.",
        "answers": "Lihat koordinat referensi",
        "guide": "Lihat langkah impor",
        "download": "Unduh MapNero Free",
        "start_file": "BACA-DULU.txt",
        "unzip": "Ekstrak ZIP, lalu buka lembar latihan PDF. File GPX bersifat opsional dan menghubungkan titik A, B, dan C.",
    },
    "pt-br": {
        "title": "Atividade de GeoPDF em sala de aula",
        "intro": "Compare dois PDFs do mesmo mapa fictício. Confira as coordenadas de dois pontos e veja se o mapa abre sem internet.",
        "files": ("Baixar o GeoPDF", "Baixar o PDF sem georreferenciamento"),
        "steps": (
            ("Compare os dois PDFs", "Abra os arquivos em um leitor de PDF e localize a grade de coordenadas. Só pela grade, você consegue dizer qual arquivo guarda o georreferenciamento?"),
            ("Importe o GeoPDF e confira dois pontos", "Abra o GeoPDF no MapNero Free para iPhone ou Android. Localize A e C no mapa e anote a latitude e a longitude em graus decimais (WGS 84)."),
            ("Reabra o mapa sem internet", "Ative o modo avião e confira se o Wi-Fi está desligado. Feche o mapa, reabra pela biblioteca e confira os mesmos pontos."),
        ),
        "columns": ("Ponto", "Latitude (°N)", "Longitude (°E)"),
        "reflection": "Quais detalhes do mapa continuaram visíveis sem internet?",
        "note": "A ilha e o trajeto são fictícios. Use os arquivos para praticar. É normal que a posição do GPS apareça fora da área do mapa.",
        "answers": "Ver coordenadas de referência",
        "guide": "Consultar os passos de importação",
        "download": "Baixar o MapNero Free",
        "start_file": "LEIA-ME.txt",
        "unzip": "Extraia o ZIP e abra a ficha em PDF. O trajeto GPX é opcional e liga os pontos A, B e C.",
    },
    "tr": {
        "title": "Sınıfta GeoPDF alıştırması",
        "intro": "Aynı kurgusal haritanın iki PDF dosyasını karşılaştır. İki noktanın koordinatlarını kontrol et ve haritanın internetsiz açılıp açılmadığını dene.",
        "files": ("GeoPDF’yi indir", "Normal PDF’yi indir"),
        "steps": (
            ("İki PDF’yi karşılaştır", "Dosyaları bir PDF okuyucuda aç ve basılı koordinat ağını bul. Yalnızca koordinat ağına bakarak hangi dosyanın coğrafi referans içerdiğini anlayabilir misin?"),
            ("GeoPDF’yi aktar ve iki noktayı kontrol et", "GeoPDF’yi iPhone veya Android’de MapNero Free ile aç. A ve C noktalarını bul. WGS 84 enlem ve boylam değerlerini ondalık derece olarak tabloya yaz."),
            ("Haritayı internetsiz yeniden aç", "Uçak modunu aç ve Wi-Fi’nin kapalı olduğunu kontrol et. Haritayı kapat, kütüphaneden yeniden aç ve aynı noktaları incele."),
        ),
        "columns": ("Nokta", "Enlem (°K)", "Boylam (°D)"),
        "reflection": "İnternet kapalıyken haritanın hangi ayrıntılarını görebildin?",
        "note": "Ada ve iz kurgusaldır. Dosyaları alıştırma için kullan. GPS konumunun örnek haritanın dışında kalması normaldir.",
        "answers": "Referans koordinatlarına bak",
        "guide": "İçe aktarma adımlarını gör",
        "download": "MapNero Free’yi indir",
        "start_file": "ONCE-OKU.txt",
        "unzip": "ZIP dosyasını çıkar ve PDF alıştırma föyünü aç. İsteğe bağlı GPX izi A, B ve C noktalarından geçer.",
    },
}
INK = colors.HexColor("#132333")
MUTED = colors.HexColor("#3C5263")
LINE = colors.HexColor("#CCD6DE")
PAPER = colors.HexColor("#F0F4F6")
STYLE = {
    "title": ParagraphStyle("Title", fontName="Helvetica-Bold", fontSize=27, leading=33, textColor=INK, spaceAfter=8),
    "body": ParagraphStyle("Body", fontName="Helvetica", fontSize=11.5, leading=16.5, textColor=INK, spaceAfter=10),
    "step": ParagraphStyle("Step", fontName="Helvetica-Bold", fontSize=14, leading=18, textColor=INK, spaceAfter=4),
    "small": ParagraphStyle("Small", fontName="Helvetica", fontSize=10, leading=14, textColor=MUTED, spaceAfter=7),
}


def link(label, url):
    return f'<link href="{escape(url)}" color="#785000"><u>{escape(label)}</u></link>'


def frame(canvas, document):
    width, height = document.pagesize
    canvas.setFillColor(INK)
    canvas.roundRect(48, height - 78, width - 96, 37, 8, fill=1, stroke=0)
    canvas.setFont("Helvetica-Bold", 17)
    canvas.setFillColor(colors.white)
    canvas.drawString(63, height - 65, "Map")
    canvas.setFillColor(colors.HexColor("#F6BA4B"))
    canvas.drawString(63 + canvas.stringWidth("Map", "Helvetica-Bold", 17), height - 65, "Nero")
    canvas.setFillColor(MUTED)
    canvas.setFont("Helvetica", 9)
    canvas.drawString(48, 30, "mapnero.com")


def make_worksheet(locale, text, filename):
    styles = STYLE
    if locale == "tr":
        pdfmetrics.registerFont(TTFont("Vera", "Vera.ttf"))
        pdfmetrics.registerFont(TTFont("Vera-Bold", "VeraBd.ttf"))
        styles = {name: copy(style) for name, style in STYLE.items()}
        for style in styles.values():
            style.fontName = "Vera-Bold" if style.fontName == "Helvetica-Bold" else "Vera"
    root = f"{SITE}/geopdf-maps-{locale}.html"
    document = SimpleDocTemplate(
        str(DOWNLOADS / filename), pagesize=A4, topMargin=101, bottomMargin=48,
        leftMargin=48, rightMargin=48, title=text["title"], author="The Nero Labs", invariant=True,
    )
    content = [Paragraph(escape(text["title"]), styles["title"]), Paragraph(escape(text["intro"]), styles["body"])]
    files = " &nbsp; | &nbsp; ".join(link(label, f"{SITE}/downloads/{name}") for label, name in zip(text["files"], FILES[:2]))
    content.extend((Paragraph(files, styles["small"]), Spacer(1, 10)))
    for index, (title, paragraph) in enumerate(text["steps"], 1):
        content.extend((Paragraph(f"{index}. {escape(title)}", styles["step"]), Paragraph(escape(paragraph), styles["body"])))
    columns = [88, (document.width - 88) / 2, (document.width - 88) / 2]
    table = Table([text["columns"], ("A", "", ""), ("C", "", "")], colWidths=columns, rowHeights=(28, 31, 31), hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PAPER),
        ("TEXTCOLOR", (0, 0), (-1, -1), INK),
        ("FONTNAME", (0, 0), (-1, 0), styles["step"].fontName),
        ("LEFTPADDING", (0, 0), (-1, -1), 11),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("GRID", (0, 0), (-1, -1), 0.6, LINE),
    ]))
    reflection = Table([("",), ("",)], colWidths=[document.width], rowHeights=(19, 19), hAlign="LEFT")
    reflection.setStyle(TableStyle([("LINEBELOW", (0, 0), (-1, -1), 0.6, LINE)]))
    references = " &nbsp; | &nbsp; ".join((
        link(text["answers"], root + "#reference-points"),
        link(text["guide"], root + "#import-steps"),
        link(text["download"], f"{SITE}/start-{locale}.html#download"),
    ))
    content.extend((
        Spacer(1, 5), table, Spacer(1, 16), Paragraph(escape(text["reflection"]), styles["step"]),
        reflection, Spacer(1, 16), Paragraph(escape(text["note"]), styles["small"]),
        Paragraph(references, styles["small"]),
    ))
    document.build(content, onFirstPage=frame)


# Include only device sheets available in the language of the practice pack.
QUICK_STARTS = {
    "fr": ("iphone", "android"),
    "tr": ("iphone", "android"),
    "es": ("iphone", "android"),
    "id": ("iphone", "android"),
    "pt-br": ("iphone", "android"),
}


def build():
    rl_config.useA85 = 0
    for locale, text in COPY.items():
        worksheet = f"mapnero-geopdf-classroom-handout-{locale}.pdf"
        make_worksheet(locale, text, worksheet)
        quick_starts = tuple(
            f"mapnero-{device}-first-map-{locale}.pdf"
            for device in QUICK_STARTS.get(locale, ())
        )
        instructions = "\n\n".join((
            text["title"], text["unzip"], "\n".join((worksheet, *quick_starts)),
            f"{SITE}/geopdf-maps-{locale}.html#classroom-exercise",
            f"{SITE}/start-{locale}.html#download",
        )) + "\n"
        entries = [(text["start_file"], instructions.encode("utf-8"))]
        entries.extend((name, (DOWNLOADS / name).read_bytes()) for name in (worksheet, *quick_starts, *FILES))
        write_pack(f"mapnero-geopdf-practice-pack-{locale}.zip", entries)


if __name__ == "__main__":
    build()

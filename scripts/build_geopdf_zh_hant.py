"""Build the Traditional Chinese quick starts and classroom ZIPs.

Requires Python 3, PyMuPDF, fonttools, reportlab and Noto Sans CJK TC
regular/bold TTC faces. Set MAPNERO_CJK_FONT_DIR if fonts are installed
outside /usr/share/fonts/opentype/noto. Uses the existing checked-in
Simplified Chinese screenshots and original fictional practice data.
"""
from pathlib import Path
import os, tempfile, shutil
from fontTools.ttLib import TTCollection
from fontTools import subset
import fitz, zipfile
from reportlab.graphics.barcode import qrencoder
downloads=Path(__file__).resolve().parents[1]/'downloads'
work=tempfile.TemporaryDirectory(prefix='mapnero-zh-hant-')
root=Path(work.name); out=root/'output'; src=root/'source'; out.mkdir(); src.mkdir()
with zipfile.ZipFile(downloads/'mapnero-geopdf-practice-pack-zh-hans.zip') as z:
    for name in ('mapnero-practice-map.pdf','mapnero-practice-map-plain.pdf','mapnero-practice-track.gpx','mapnero-practice-map-readme.txt','mapnero-iphone-first-map-zh-hans.pdf','mapnero-android-first-map-zh-hans.pdf'):
        (src/name).write_bytes(z.read(name))
font_dir=Path(os.environ.get('MAPNERO_CJK_FONT_DIR','/usr/share/fonts/opentype/noto'))
texts={
'iphone': '在 MapNero 開啟 Import Map，選擇 Select from Files，從「檔案」App 選取下載的 GeoPDF，儲存並開啟地圖。',
'android': '在 MapNero 開啟 Add Map，選擇 Import PDF Map（匯入 PDF 地圖），再選取檔案並開啟地圖。'}
title='GeoPDF 快速入門'
steps=[('1. 下載練習地圖','開啟練習頁面並儲存免費 GeoPDF。地圖為虛構島嶼，僅供練習，不可用於導航。'),('2. 匯入 GeoPDF',''),('3. 核對座標並離線重新開啟','核對 A、B、C 三點（WGS 84 / EPSG:4326）。\n開啟飛航模式並關閉 Wi-Fi，再從地圖庫重新開啟地圖，確認仍可顯示。')]
labels=['MapNero',title,'iPhone','Android','畫面為英文介面範例。','北緯','東經','A  0.0060°  /  0.0044°','B  0.0084°  /  0.0082°','C  0.0138°  /  0.0144°','開啟繁體中文練習頁面','免費下載 MapNero（無廣告）','https://www.mapnero.com/geopdf-classroom-zh-hant.html','https://www.mapnero.com/start-zh-hant.html','GeoPDF 與一般 PDF 外觀可能相同；只有具地理參考資訊的檔案可以按座標定位。']
textall=''.join(labels+list(texts.values())+[x for step in steps for x in step])
for weight in ['Regular','Bold']:
    collection=TTCollection(font_dir/f'NotoSansCJK-{weight}.ttc')
    font=collection.fonts[3]
    options=subset.Options(retain_gids=True)
    sub=subset.Subsetter(options=options); sub.populate(text=textall); sub.subset(font)
    font.save(root/f'TC-{weight}.otf')
def draw_qr(page,url,x,y,side):
    qr=qrencoder.QRCode(5,qrencoder.QRErrorCorrectLevel.M)
    qr.addData(url); qr.make()
    mods=qr.modules; n=len(mods); cell=side/(n+8)
    page.draw_rect(fitz.Rect(x,y,x+side,y+side),fill=(1,1,1),color=None)
    shape=page.new_shape()
    for r,row in enumerate(mods):
        for c,value in enumerate(row):
            if value:
                xx=x+(c+4)*cell; yy=y+(r+4)*cell
                shape.draw_rect(fitz.Rect(xx,yy,xx+cell,yy+cell))
    shape.finish(fill=(0,0,0),color=None);shape.commit()
def txt(page,point,s,size=12,bold=False,color=(.09,.13,.17)):
    page.insert_text(point,s,fontsize=size,fontname='TCB' if bold else 'TCR',color=color)
def box(page,rect,s,size=12,bold=False):
    h=page.insert_textbox(rect,s,fontsize=size,fontname='TCB' if bold else 'TCR',color=(.09,.13,.17),lineheight=1.38)
    if h<0: raise ValueError((s,h))
def qr_row(page,y,label,url):
    rect=fitz.Rect(46,y,549,y+62)
    page.draw_rect(rect,color=(.45,.49,.51),width=.7)
    txt(page,(59,y+36),label,12,True)
    draw_qr(page,url,480,y+2,58)
    page.insert_link({'kind':fitz.LINK_URI,'from':rect,'uri':url})
for platform in ['iphone','android']:
    document=fitz.open(); p=document.new_page(width=595,height=842)
    p.insert_font(fontname='TCR',fontfile=str(root/'TC-Regular.otf'));p.insert_font(fontname='TCB',fontfile=str(root/'TC-Bold.otf'))
    txt(p,(46,72),'MapNero',29,True)
    txt(p,(46,103),f'{title} / '+('iPhone' if platform=='iphone' else 'Android'),18,True)
    txt(p,(46,145),steps[0][0],14,True);box(p,fitz.Rect(46,155,549,208),steps[0][1],12)
    txt(p,(46,222),steps[1][0],14,True);box(p,fitz.Rect(46,232,549,285),texts[platform],12)
    original=fitz.open(src/f'mapnero-{platform}-first-map-zh-hans.pdf')
    ref=original[0].get_images()[0][0]; im=original.extract_image(ref)
    scale=min(265/im['width'],125/im['height']);w=im['width']*scale;h=im['height']*scale
    p.insert_image(fitz.Rect(46,288,46+w,288+h),stream=im['image'])
    txt(p,(46,433),'畫面為英文介面範例。',10)
    txt(p,(46,466),steps[2][0],14,True);box(p,fitz.Rect(46,478,549,535),steps[2][1],12)
    txt(p,(46,552),'北緯 / 東經',11,True)
    txt(p,(46,571),'A  0.0060°  /  0.0044°',11);txt(p,(211,571),'B  0.0084°  /  0.0082°',11);txt(p,(376,571),'C  0.0138°  /  0.0144°',11)
    box(p,fitz.Rect(46,590,549,630),labels[-1],11)
    qr_row(p,645,'開啟繁體中文練習頁面','https://www.mapnero.com/geopdf-classroom-zh-hant.html')
    qr_row(p,719,'免費下載 MapNero（無廣告）','https://www.mapnero.com/start-zh-hant.html#download')
    document.set_metadata({'title':'MapNero '+title+' · '+platform,'author':'MapNero'})
    target=out/f'mapnero-{platform}-first-map-zh-hant.pdf'
    document.save(target,garbage=4,deflate=True)
    chk=fitz.open(target);assert len(chk)==1;assert '下載練習地圖' in chk[0].get_text();assert len(chk[0].get_links())==2
    chk[0].get_pixmap(matrix=fitz.Matrix(1.4,1.4)).save(out/f'{platform}.png')
start='''MapNero · GeoPDF

解壓縮 ZIP，按照適用於手機的指南操作。匯入 GeoPDF，核對 A、B、C 三個參考點，開啟飛航模式並關閉 Wi-Fi，再重新開啟地圖。再開啟一般 PDF 比較差異。地圖和 GPX 航跡均為虛構，僅供練習，不可用於導航。

WGS 84 / EPSG:4326
A: 0.0060 N, 0.0044 E
B: 0.0084 N, 0.0082 E
C: 0.0138 N, 0.0144 E

https://www.mapnero.com/geopdf-classroom-zh-hant.html
https://www.mapnero.com/start-zh-hant.html#download
'''
with zipfile.ZipFile(out/'mapnero-geopdf-practice-pack-zh-hant.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
    z.writestr('START-HERE.txt',start)
    for n in ['mapnero-practice-map.pdf','mapnero-practice-map-plain.pdf','mapnero-practice-track.gpx','mapnero-practice-map-readme.txt']:
        z.write(src/n,n)
    for platform in ['iphone','android']:
        n=f'mapnero-{platform}-first-map-zh-hant.pdf';z.write(out/n,n)
with zipfile.ZipFile(out/'mapnero-geopdf-practice-pack-zh-hant.zip') as z:assert z.testzip() is None

# Keep the original 48 guide files byte-for-byte intact inside the new archive.
with zipfile.ZipFile(downloads/'mapnero-geopdf-print-guides-24-languages.zip') as original, zipfile.ZipFile(out/'mapnero-geopdf-print-guides-25-languages.zip','w',compression=zipfile.ZIP_DEFLATED) as aggregate:
    assert len(original.namelist()) == 48 and original.testzip() is None
    for name in original.namelist():
        aggregate.writestr(name,original.read(name))
    for platform in ('iphone','android'):
        n=f'mapnero-{platform}-first-map-zh-hant.pdf'
        aggregate.write(out/n, 'zh-hant/'+n)
with zipfile.ZipFile(out/'mapnero-geopdf-print-guides-25-languages.zip') as z:
    assert len(z.namelist()) == 50 and z.testzip() is None
for path in out.iterdir():
    if path.suffix in ('.pdf','.zip'):
        shutil.copy2(path,downloads/path.name)
work.cleanup()

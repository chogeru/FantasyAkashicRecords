# 幻想のアカシックレコード

ノベルゲームを制作する同人サークル「幻想のアカシックレコード」の公式サイトです。

代表 MKTkakumei ／ メンバー Abubu831

## ページ構成

- トップページ — お知らせ、作品紹介、サークル紹介、冬コミの出展予定
- 作品ページ — [ループと観測者の現実](https://chogeru.github.io/FantasyAkashicRecords/#loop)
- 作品ページ内のリンクは `#loop-story`、`#loop-about`、`#loop-event` で直接開けます。

## 更新と公開

GitHub Pages の配信元は main ブランチのルートを想定しています。ビルドは不要です。
`index.html`、`site.css`、`site.js`、`assets/`、`.nojekyll` を一緒に配置します。
ローカルでの確認には、このフォルダで `python -m http.server 8000` を実行し、ブラウザで http://localhost:8000/ を開きます。

お知らせ、あらすじ、頒布予定は index.html で編集できます。あらすじは仮原稿です。冬コミの当落、スペース番号、作品の価格は確定後に更新してください。
BGMは初期状態でオフです。音源を変更する場合は assets/memory.mp3 を差し替えます。
書体には Noto Serif CJK JP のサブセットを使用しています（assets/OFL.txt）。新たに追加した文字は端末の明朝体で補完されます。

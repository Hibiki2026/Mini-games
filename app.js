'use strict';
// 新作はカード定義に addedAt（公開日時・タイムゾーン付き）を入れると7日間「新しいゲーム」に出る。
const games=[
{id:'marioh',addedAt:'2026-12-22T20:55:00+09:00',name:'莉夫人　まり雄',category:'action',color:'#ffca42',src:'games/marioh/index.html?v=clock53',description:'６つの島で道を選び、砦の宝箱を目指す全30コースの横スクロールアクション。',thumbnail:'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20640%20360%22%3E%3Crect%20width%3D%22640%22%20height%3D%22360%22%20fill%3D%22%2367d5ff%22%2F%3E%3Ccircle%20cx%3D%22535%22%20cy%3D%2284%22%20r%3D%2260%22%20fill%3D%22%23fff3ae%22%2F%3E%3Cpath%20fill%3D%22%2336b99e%22%20d%3D%22M0%20310Q100%2045%20272%20310Q465%2012%20640%20280V360H0%22%2F%3E%3Cpath%20fill%3D%22%2396504b%22%20stroke%3D%22%23a4e94b%22%20stroke-width%3D%2216%22%20d%3D%22M-10%20364V303H652V370%22%2F%3E%3Cg%20transform%3D%22translate(90%20108)%20rotate(-12%2065%2090)%22%3E%3Cpath%20fill%3D%22%23202143%22%20d%3D%22M10%200H134V92H112V155H135V183H70V150H55V184H0V160H22V90H10Z%22%2F%3E%3Cpath%20fill%3D%22%23ffd792%22%20d%3D%22M40%2021H133V80H40Z%22%2F%3E%3Cpath%20fill%3D%22%23126f78%22%20d%3D%22M0%200H140V25H-20V12H0Z%22%2F%3E%3Cpath%20fill%3D%22%23ffbc27%22%20d%3D%22M30%2093H103V139H30Z%22%2F%3E%3Cpath%20stroke%3D%22%23202143%22%20stroke-width%3D%228%22%20d%3D%22M96%2034V49M85%2059Q99%2078%20115%2057%22%2F%3E%3C%2Fg%3E%3Cpath%20fill%3D%22%23ffd339%22%20stroke%3D%22%23fff6ac%22%20stroke-width%3D%227%22%20d%3D%22M155%2012L187%2046L155%2080L123%2046Z%22%2F%3E%3Cg%20font-family%3D%22sans-serif%22%20font-weight%3D%22900%22%20fill%3D%22white%22%20stroke%3D%22%23202143%22%20stroke-width%3D%2212%22%20paint-order%3D%22stroke%22%3E%3Ctext%20x%3D%22284%22%20y%3D%22145%22%20font-size%3D%2271%22%3E%E8%8E%89%E5%A4%AB%E4%BA%BA%3C%2Ftext%3E%3Ctext%20x%3D%22266%22%20y%3D%22253%22%20fill%3D%22%23ffda56%22%20font-size%3D%22107%22%3E%E3%81%BE%E3%82%8A%E9%9B%84%3C%2Ftext%3E%3C%2Fg%3E%3C%2Fsvg%3E'},
{id:'hib-brawl',addedAt:'2026-12-19T19:39:00+09:00',name:'Hibブロスタ',category:'action',color:'#7045ee',src:'games/hib-brawl/index.html',coverRevision:'?v=hibBrawl1',description:'109体・7モードのCPU対戦。卓球と共通のトロフィーでキャラを解放！'},
{id:'territory-tennis',addedAt:'2026-12-27T10:49:00+09:00',name:'テリトリー・テニス',category:'sports',color:'#26bce955',src:'games/territory-tennis/index.html?v=1',cover:'games/territory-tennis/cover.webp',thumbnail:'games/territory-tennis/cover.webp',description:'テニス×リバーシ！ 8×8のコートでラリーを制し、90秒の陣取り戦に勝とう。'},
{id:'badminton',addedAt:'2026-12-12T01:00:00+09:00',name:'逆を突け！バドミントン',category:'sports',color:'#b2ea6155',thumbnail:'games/badminton/cover.svg',src:'games/badminton/index.html?v=direct1',description:'奥へクリア、手前にドロップ。指1本で相手の逆を突く3Dシングルス。'},
{id:'eight-ball',addedAt:'2026-12-11T22:15:00+09:00',name:'8 BALL / ビリヤード',category:'sports',color:'#21876b55',thumbnail:'assets/thumbnails/eight-ball.svg',src:'games/eight-ball/index.html?v=cueTouch1',description:'指でキューを引いて狙う8ボール。CPU対戦・2人対戦・練習。'},
{id:'rope-rush',addedAt:'2026-12-11T16:31:00+09:00',name:'ROPE RUSH / スイングフック',category:'action',color:'#63eac855',thumbnail:'assets/thumbnails/rope-rush.svg',src:'games/rope-rush/index.html?v=1',description:'指1本でロープをつないで飛ぶ！ AI試走済みの無限自動生成ステージ・対戦・爆速。'},
{id:'smart-ball',addedAt:'2026-12-11T00:59:00+09:00',name:'十球スマートボール',category:'action',color:'#d7a95855',thumbnail:'games/smart-ball/cover.webp',src:'games/smart-ball/index.html?v=launch3&hubIntro=1',description:'16台・6ルールの十球勝負と無限球タイムアタック！'},
{id:'pin-bowling',addedAt:'2026-12-11T00:25:00+09:00',name:'ピンで決めろ！ボウリング',category:'sports',color:'#41c4ec55',src:'games/pin-bowling/index.html?v=1',description:'指で投げる3Dボウリング。10フレーム・残りピン12配置・自由練習。'},
{id:'baseball-project',addedAt:'2026-12-28T19:50:00+09:00',src:'games/baseball-project/index.html?v=3d-live-20261229',name:'野球ゲーム（仮）',category:'sports',color:'#e6b94d55',cover:'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABELDA8MChEPDg8TEhEUGSobGRcXGTMkJh4qPDU/Pjs1OjlDS2BRQ0daSDk6U3FUWmNma2xrQFB2fnRofWBpa2f/2wBDARITExkWGTEbGzFnRTpFZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2f/wAARCABbAKADASIAAhEBAxEB/8QAGgAAAwEBAQEAAAAAAAAAAAAAAwQFAgYBAP/EADgQAAIBAwIEAwUIAQMFAAAAAAECAwAEERIhBRMxQSJRYXGBkaGxBhQjMkJSwfDRM2KyFSRykuH/xAAZAQADAQEBAAAAAAAAAAAAAAABAgMABAX/xAAjEQACAgICAgMAAwAAAAAAAAAAAQIREiEDMRNBIlFhBDKB/9oADAMBAAIRAxEAPwDiwuTWxHv0yKJGgZtqv8O+z017ZmaPBwcae5qglnOacDpXxWqt5w6S2Yq6FSOoIpLl4PUZ8qNAsWVCelE5DY7fGjxxfqHfanbOzNww1OAM4BJoN0OlZIeMocEEV4OhGBvV7ifBXt1Y7toOG26H/B7VNS1LKNsE0FJMzi0J6TX2mqkvCbmG55RTLjcaRnI7GmE4A645zhPTvTLbpE5SS7IoXaiJAT+bIBGc4qrNZ2kJ0MWLA7neii3ttIWNmVjuO+mnlCvY8VeyU1sPERkj9Pr/AHel5Y9LFcg48qtyWehQVxIG6MDt7CKLb8Cmvo1ZiFDE6dvzH+9+1Rcsex8bObxWkQN59KcvbE2shUkMASMqe9CGgKNJ8R6jHSnWyb0DEWlq8Kb7b0aNWanrTh8lxIAqamboAKICSUI7VkjFdLxD7PTWVmJ5NIycac7iuflTBoBCQDSwIOa7j7NcUgjslgcaGBzq7GuHicOcYIPpvT9tcGJ1wdsYyK2mDaO6vLa3vU/EVXB6MOo99cmeGwrxHRIrNGxIwDg+6n7S/YLsxVj8681JNMA5wM9u3soxQrYje/Z+e0XnQ/jW7dHAxj0I7UtHGJYTAx0NnKH1rrYhe2sbS27LJGfE7bsrbdx1BqZNcW1xOum2TLthkQj83mp/ikmx42+wPDuI402l+RqA0pIw2x+1vT6U9FweCa4kbGEA3BO6n+a8u+EW/EYWSCXE6jZWGlh6EdR7aX4FfPBJJZXzcuVCBG7fQ+lQbVWiitrEZuNcelIFCRkY1t+Y1uzsjBcqkX41+4zqfpAP3EefkKNNcokx5ahrxwcEnKp6/wCB7zUia9NrIPuchMobU83Uuf8AH1q8FJRsm4pdD1/A0kzQyRRLeruTpGJ1/cvkfMUvaXHItpHlgjyToHhAPrilob03UhN7JiQtqSboUP8Aj6VTju45pWhuEC3AXBPQMD3/AL7RTp/Zozd16MWFtbMOYYmVeiqGyHx9KT4pxZpWa2siMnwvIo2x+1fT61rjd6ZWTh/DjqJysjr36bD0o1pwaKyt+XcSYmbcKu7HzAHrXNkn8mdL+T/DnpEiR0gkLsgYlyvUmnLP7Py3ztcvGLW1z5Z9yjuaowS28U76rVPwzgLIR182Pp5VTka7voVklaNIl8SOMhV27DvXRDo551dI5wcOibiJSIFY1IGCcn311dnbQWSDQoTHVj1PvqBqS3mKoS2+2e/qa1d8QdgF1kkdaMkTTH/tJxK3ks2hXLsSDqHQVw0wBY591PXNyZHfJ8OMZNISyBTjGT8qFJDbYMK0bAjOexFEjZkIIOO+xr4RsCMA1sMwU5XIOxNAI7FebDPbuKowSrIodupPXpUWFUIwW0n1FUbKHMm7KVXGcHtmmixJdF+d2t7TnQShJM43JUkn1HWhXqqlnFeSlXlkQEI8A3zjGTnzooszPO9uzKA58BJOMHpij8ZjtLluQbrk8lgAoiLZAGMfOubklT0V4lcbYhaZubdrqWRouU2EwpbORnGdVfRyrd8PTiFwQvLLLH+DksB3zq8qNeGGz+zhhhkLHDMGZNOok4Bx5Yr7iaRW32egslYc1Y1Uj1Y5P0qeRWjFpBA3DEnnkeH71uRyyxIz56ulN23DLCO3eZpOYij9pUj4k7UPii2ZijsZrgxLDGi7JqBI3PcelL8SmFpwZYLRCbdgVMmRq8zkdiewouUpaswGfgU12DLArGHqCAN/ZQLiCaC20XIKLFgRON2Unsd+hPwpngtxdX+kvNyLVMKTIF3HYDbqf/teTzw3/GobZCFgilDMx2zjOfcMGvQiqRxOclMHzZOGhlngRZ5Rs2ME9B89q1zGjDSmTW5RZHTxAlScLlh/xpiSXhMtwZJebIQPyrt3znA3+lCBS/4hHb2peC1UA6JDsuATq9w86RwjF5MeM5zqKPY4EkgeQwoJJfBGqjCjfcn54z33otnEBYDXKeYo06dyVxt7BTUEyXPFuTbRsbSODSGCnGdsD4fWl3d7e5Ky6HdpGKqraiwzkbDp8a4o87Unkd0uNUkv9JMzLAWy2WpGS5whYY3Pc7/CqXFGJxGBErSEsdK+vTzqHMFx1JrpjJyVnLKNOgErs5yTnNC0sxpgZzsoHrWDGxbuaIAiswIUAEnppbPyNbEiYwwwR5gilgpH7sfGtjWBpByD1GMUuxhyOJZPyeLbO29M2gEUwLnUp2IFIxSSLqAwNS6TpIGR8qZtyRpQassepyaKk07A1ejpYLrD2qtjTArSl8/p6L8yfhUXiLG94isWkFhhDnzO5/5D4UMXz6DGNMaM3iLeIkDoPLbr33Jpu0sbS7RldpDId86hkn1zUnF8krSHTUI0w3EyLm4toYzmJ5FUt2VE33rV4/3ni1qD/pFzM79gF2H99aRm+z8seo5QYOy9WNKz8Oe1t2lmeJACFUEElj3x6DzoPikgqaZburSDiMiSS3SRgZ1fhMx3Pw6ACs8RWOd47OxIdEAMjZzoUeeO58qjRwTNFy+SplPiVd8Sr/t7Z+tAX7zNJpghRGY55ecn4dKbjgr+QspN/wBSlPdxwSRwhVZOhU74Hfp+ruTTYa254Z5oYuapDENqOrbv5EfzW+FfZ8swuLkiUpgDUdIz5bV0Vxb2kvDxmBE0sFcYHh333q8v5FvS6Fjw0uznDDwgSl3nViTldci6c+zFAPEJYbaRk8Qc+EuASqnoB6nr7MeVY4rw77veMkTtIpxoDnsfPHwo/D+GXNzMskwV0DeOJvDj3dvrSctT36KcL8d3t+jMPELw8mOVWCvk6csAwwfX0razwapZnSZG5Y5Sk7bHDY+XxrXE4bK4uWC6kSJcHcMNs/5qKBGkgMZzJnCjGT5VBccG7WiznNR2tmrhpJ2BcqNOwHShPGEAL+HbbO2azLKDkAtjtQnldgNhgDA1HoKqtHO9s91x7BRqJ2wBnNDdizFSoGn97Y+lZyzLjOw7YzWCuSPE2O5JwK2wFEcXRmBls7SQZ3AjK/SiLe8Ok067LQvflzb/ADpWG2XUdW646GtG01HA3Gds7CmybMopdDerhUn+n96iGe4VqIltYyKWjvdIB6SREZ94zUwQYx4dz0BFFWIqFwMlgfD5UcgKNew9zaKskaw3Ec5k2UREk/MU5EiWhiAmWSV/zoAECAevnU3kHqjMr9tORivbFuXdq8w5oG+ljs3pWyraCuzpU4jbtErXEhTH5ZRs3sYfzXknBmvZRcO6yL1RNwD7R5elRLxhz2mUHlg/hKwx8R6ViG5mDnEzq2dmXcZpo8mS2LKKTtHSHhM8qksUVs5VlwMHzo9pwq1M3MupImuCMswbdvX21EbiNyV5Zuo2YH8z5P8AFb55nAxcRrINwU6/3070bT6ETafZ0jvbKrWcciqSNQP7fXPep7rdpHMtxLEiOxyS2Tjp0qYZ0tlP/dHnMcswGWP98u1C/wCoxwOHSIySD9cpz8q53cXSOpVIZube5gdOJQh3jiARlk6so7470W740Li1DWwwGHjYnf2eyp19xWSaYukjupwVB2047UvaafvKzEHlsfxUUfQf0VNx9yGtJ6GBdWk9ubaXRCwG0g2De3FLWlqt1rea5iQrjJlJ3+FAuQkl6WiHKUnoDsKYlCrGAuogjdqtGuyU7Zma1sEOXvgfRImIrMbcLjRhK12wPZAqgn35pbk5VtSlz1GB08zW4rZSm6hXyTn08qLdipV2Ga84aiNosWf/AM59/kKCeJR6fBa2yY/2M31rM1osI2XxYz5isJGY8lo03UjDb+8etHJmxSMJeMunxagP0npVJLmK5jGSC2NwNqmcpB+kUzbooOyj4VPJGTHBarMfwmK7b56V9LGEHjBZh+003YgbbCmgqljkChkh0mQhdcptlYMBjasG5Q7iBlPpVedFG4UfClVkYHbHwpfJ+CytaZPe4DAARSZHzr0P4NlkXPUKuc1VSVz3+VFjmc58XT0oeX8FyI4JYZ5UgPYBDiieLVkRS/8AqaqR3EpfdzXr3c4lIEhwK3mf0a0STrJBMUnr4TQ8kAExSFhvupx7KtR3U7S4MhIxXhuZQT4zQ8r+g5EYyARnCSas91rCXJXIMUgB9lXDPJj83yrxpXB6/Kt5fw2RNt5kI8ULYG/YE14rtI7AI4Xyp9pGLbkfAU5AoK7gfCmU/wAGjciYY4pCqpHoA2IrIRIpG8bYP6e1WJI1HRR0qdeIoP5RTZBaaEry8CeFG2xj3d6Sa6ADBSST+45FHmjQndR8KA0Uf7BRzQjZ/9k=',thumbnail:'assets/thumbnails/homerun-sign.svg?v=new-baseball-1',description:'選手を集めて育成し、オーダーを組んでリーグ優勝を目指す新しい野球ゲーム。'},
{id:'baseball-legacy',name:'3D野球（旧作）',category:'sports',color:'#d7a94b55',src:'games/homerun-sign/index.html?v=legacy-restore-20261229',thumbnail:'assets/thumbnails/homerun-sign.svg?v=legacy-restore-20261229',description:'以前の野球ゲーム。試合・ホームランダービー・打撃練習を収録。'},
{id:'tricky-free-kick',addedAt:'2026-12-10T23:47:52+09:00',name:'フリーキック',category:'sports',color:'#38b98155',thumbnail:'assets/thumbnails/tricky-free-kick.svg',description:'壁とキーパーの裏をかき、カーブや低い弾道でゴールを狙う3Dフリーキック。'},
{id:'block-nuki-volley',addedAt:'2026-12-10T22:53:08+09:00',src:'games/block-nuki-volley/index.html?v=gal-v1',coverRevision:'?v=gal1',name:'ブロック抜きバレー',category:'sports',color:'#f4ae6355',thumbnail:'assets/arcade-covers/block-nuki-volley-gal.svg',description:'スマッシュとフェイントを使い分け、相手のブロックを抜いて得点しよう。'},
{id:'table-tennis',addedAt:'2026-12-10T19:07:14+09:00',name:'卓球',category:'sports',color:'#2588ad55',thumbnail:'assets/thumbnails/table-tennis.svg',description:'スワイプで打ち返す3D卓球。CPU対戦と回転練習。'},
{id:'giri-slide',addedAt:'2026-12-10T18:12:56+09:00',name:'ギリ止めスライド',category:'action',color:'#52c9df55',thumbnail:'assets/thumbnails/giri-slide.svg',description:'指で弾いて、摩擦を読み、わっかのど真ん中で止めよう。'},
{id:'quarry-rush',addedAt:'2026-12-09T20:52:21+09:00',name:'クォーリー・ラッシュ',category:'action',color:'#ef9c4e55',src:'games/quarry-rush/hub.html?v=free15',description:'レース、47都道府県のフリー走行、ドローイングで作る自作コース。'},
{id:'crane-game',addedAt:'2026-12-07T22:29:41+09:00',src:'games/crane-game/index.html?v=r25',name:'クレーンハブ',category:'action',color:'#e9538655',thumbnail:'assets/thumbnails/crane-game.svg',description:'通常・橋渡し・スイートランドの3種類で景品を集めよう。'},
{id:'shogi',name:'将棋',category:'board',color:'#ad803e55',src:'games/board-games/index.html?game=shogi&entry=dedicated-shogi-menu-v5',description:'木の駒を動かし、持ち駒を使ってCPUの王を詰ませよう。'},
{id:'othello',name:'オセロ',category:'board',color:'#23835b55',src:'games/board-games/index.html?game=othello&v=dedicated-menu-4',description:'黒と白の石を挟んで裏返す。CPUとの読み合いに挑戦。'},
{id:'chess',name:'チェス',category:'board',color:'#8396bf55',src:'games/board-games/index.html?game=chess&v=dedicated-menu-4',description:'キングを守りながら、相手をチェックメイト。'},
{id:'mahjong',addedAt:'2026-12-26T11:29:00+09:00',name:'麻雀',category:'board',color:'#16705c77',src:'games/mahjong/index.html?v=1',cover:'games/mahjong/cover.svg',description:'CPU3人とリーチ麻雀。一局戦・東風戦・半荘戦に、待ち牌表示と打牌ヒントも。'},
{id:'suika',name:'スイカガーデン',src:'games/suika/index.html?v=garden1',coverRevision:'?v=garden1',category:'puzzle',color:'#467f4155',description:'果物を合体！ 90秒ラッシュ、ツインドロップ、スイカ祭りなど全10モード。'},
{id:'collapse-tower',addedAt:'2026-12-06T22:54:11+09:00',name:'崩壊寸前タワー',category:'action',color:'#f7a85f55',thumbnail:'assets/thumbnails/collapse-tower.svg',description:'ブロックを積み上げる物理タワー。弱い風と少しずつ加速する落下タイミングに挑戦。'},
{id:'sway-fruit',addedAt:'2026-12-05T19:46:55+09:00',name:'横揺れフルーツ',category:'puzzle',color:'#36a9a955',thumbnail:'assets/thumbnails/sway-fruit.svg',description:'船の傾きを利用して果物を合体。海に落とさずスイカを作ろう。'},
{id:'garden-gnome',name:'Garden Gnome',category:'action',color:'#8d4dc055',description:'タイミングを合わせてノームを飛ばす、庭の大冒険。'},
{id:'pacman',name:'Pacman',category:'action',color:'#d2ad2455',description:'迷路を駆け抜け、ゴーストをかわしてドットを集めよう。'},
{id:'floppy2048',src:'games/floppy2048/index.html?v=saveguard1',name:'Floppy 2048',category:'action',color:'#bf6c3155',description:'空を飛ぶ2048。タイミングと数字に挑戦。'},
{id:'floppy-bird',name:'Floppy Bird',src:'games/floppy-bird/index.html?v=pip1',coverRevision:'?v=pip1',category:'action',color:'#3485a355',description:'タップで羽ばたいて、障害物のすき間を進もう。'},
{id:'tetris',name:'Tetris',category:'puzzle',color:'#794dd255',description:'ブロックを回転させて、ラインを消そう。'},
{id:'block-blast',name:'Block Blast',category:'puzzle',color:'#3d8e7655',description:'形を見極めて配置。縦と横の列をそろえよう。'},
{id:'2048',name:'2048',category:'puzzle',color:'#b0813255',description:'同じ数字を重ねて、2048の先へ。'}];
const $=id=>document.getElementById(id);
const countsEndpoint="https://script.google.com/macros/s/AKfycbzBgXPQmLzWdmkvpZohYKoLe-QURBgyLHOzMxnotfznjXxlljnWqkrxEvNhS0ZBTPHR/exec";
const countBadges=new Map();
const countFormat=new Intl.NumberFormat('ja-JP');
let countsRequest=0;

function refreshCounts(){
  const request=++countsRequest;
  const callback='miniCounts_'+Date.now().toString(36)+'_'+request.toString(36);
  const script=document.createElement('script');
  const url=new URL(countsEndpoint);
  url.searchParams.set('action','counts');
  url.searchParams.set('callback',callback);
  let timer;
  function cleanup(){
    clearTimeout(timer);
    delete window[callback];
    script.remove();
  }
  window[callback]=result=>{
    if(request===countsRequest&&result?.ok===true&&result.counts){
      const apply=(id,badge)=>{
        const n=result.counts[id];
        badge.hidden=!Number.isSafeInteger(n)||n<0;
        if(!badge.hidden)badge.textContent='閲覧 '+countFormat.format(n)+'回';
      };
      for(const [id,badge] of countBadges)apply(id,badge);
      for(const badge of document.querySelectorAll('[data-game-open-count]'))apply(badge.dataset.gameOpenCount,badge);
    }
    cleanup();
  };
  script.src=url.href;
  script.async=true;
  script.onerror=cleanup;
  timer=setTimeout(cleanup,12000);
  document.head.append(script);
}
function recordGameOpen(id){
  const body=new URLSearchParams({action:'click',game:id});
  fetch(countsEndpoint,{method:'POST',mode:'no-cors',credentials:'omit',keepalive:true,body})
    .then(()=>{if(!current)refreshCounts();})
    .catch(()=>{}); // 記録先が使えなくてもプレイは続ける。
}

let current=null,returnFocus=null,returningToLobby=false;
let waitingFrame=null, loadingTimer, loadingLimit;
function clearGameLoading(){
  clearTimeout(loadingTimer);
  clearTimeout(loadingLimit);
  waitingFrame=null;
  $('game-loading')?.remove();
}
function watchGameLoad(frame){
  clearGameLoading();
  if(frame.dataset.loaded==='yes')return;
  waitingFrame=frame;
  loadingTimer=setTimeout(()=>{
    if(waitingFrame!==frame||frame.hidden||!frame.isConnected)return;
    const status=document.createElement('div');
    status.id='game-loading';
    status.setAttribute('role','status');
    status.innerHTML=$('collection-loading-screen').innerHTML;
    $('stage').append(status);
    // Never obstruct a playable game indefinitely if a secondary resource stalls.
    loadingLimit=setTimeout(clearGameLoading,12000);
  },180);
}

for(const g of games){
  const b=document.createElement('button');
  b.type='button';
  b.className='card';
  b.dataset.category=g.category;
  if(g.addedAt)b.dataset.addedAt=g.addedAt;
  b.style.setProperty('--accent',g.color);
  b.innerHTML=`<div class="art"><img alt="" width="640" height="360" loading="lazy" decoding="async"></div><div class="info"><small>${g.category.toUpperCase()}</small><h2>${g.name}</h2><p>${g.description}</p><div class="card-meta"><span class="play">PLAY NOW ↗</span><span class="open-count" hidden></span></div></div>`;
  countBadges.set(g.id,b.querySelector('.open-count'));
  const cover=b.querySelector('img');
  const isNewCover=g.id==='collapse-tower'||g.id==='crane-game';
  const fallback=g.thumbnail||'assets/thumbnails/'+g.id+'.jpg';
  let usedFallback=false;
  cover.style.visibility='hidden';
  cover.addEventListener('load',()=>{if(cover.naturalWidth>0)cover.style.visibility='visible';});
  cover.addEventListener('error',()=>{
    cover.style.visibility='hidden';
    if(!usedFallback){usedFallback=true;cover.src=fallback;}
    else cover.removeAttribute('src');
  });
  const revision=g.coverRevision||(g.id==='quarry-rush'?'?v=grid2':isNewCover?'?v=workshop-covers1':'');
  cover.src=g.cover||(g.id==='marioh'?g.thumbnail:'assets/arcade-covers/'+g.id+'.webp'+revision);
  b.onclick=()=>{
    returnFocus=b;
    lastScroll=window.scrollY;
    history.pushState({folder,scroll:lastScroll},'', '#'+g.id);
    route();
  };
  $('games').append(b);
}
const newestWindow=7*24*60*60*1000;
const folders=new Map([
  ['sports', {name:'スポーツ', emoji:'⚽', color:'#74eec9'}],
  ['puzzle', {name:'パズル', emoji:'🧩', color:'#ffcf7c'}],
  ['action', {name:'アクション', emoji:'⚡', color:'#ff9e92'}],
  ['board',  {name:'ボードゲーム', emoji:'♟️', color:'#b9adff'}],
  ['new',    {name:'新しいゲーム', emoji:'✨', color:'#ffcb7d'}],
  ['all',    {name:'すべてのゲーム', emoji:'🎮', color:'#8ed8ff'}],
]);
const cards=Array.from($('games').children);
const folderLinks=new Map();
let folder=null, lastScroll=0, homeScroll=0;
$('collection-total').textContent=games.length+' GAMES · TAP TO PLAY';

function matches(game,key,now){
  if(key==='all')return true;
  if(key!=='new')return game.category===key;
  const age=now-Date.parse(game.addedAt);
  return age>=0 && age<newestWindow;
}
for(const [key,info] of folders){
  const shortcut=key==='new'||key==='all';
  const a=document.createElement('a');
  a.className=shortcut?'collection':'folder';
  a.href='#folder/'+key;
  a.dataset.folder=key;
  a.style.setProperty('--folder-color',info.color);
  a.innerHTML=`<span class="folder-emoji" aria-hidden="true">${info.emoji}</span><span class="folder-label">${info.name}</span>`;
  if(key==='new')a.title='公開から7日以内';
  folderLinks.set(key,a);
  $(shortcut?'collections':'genres').append(a);
}

function refreshFolders(){
  const now=Date.now();
  for(const [key,info] of folders){
    const list=games.filter(game=>matches(game,key,now));
    if(key!==folder)continue;
    const count=list.length+'本';
    $('folder-title').textContent=info.name;
    $('folder-count').textContent=count;
    cards.forEach((card,i)=>{card.hidden=!matches(games[i],key,now);});
    $('games-empty').hidden=!!list.length;
    $('games-empty').textContent=key==='new'?'この7日間に公開されたゲームはありません。':'このジャンルのゲームはまだありません。';
  }
}
function showFolder(key,fromGame){
  const previous=folder;
  folder=folders.has(key)?key:null;
  $('folder-home').hidden=!!folder;
  $('folder-bar').hidden=!folder;
  $('games').hidden=!folder;
  $('games-empty').hidden=true;
  $('lobby').classList.toggle('in-folder',!!folder);
  refreshFolders();
  if(fromGame && returnFocus && !returnFocus.hidden && previous===folder){
    returnFocus.focus({preventScroll:true});
    window.scrollTo(0,lastScroll);
  }else if(previous && !folder){
    folderLinks.get(previous).focus({preventScroll:true});
    window.scrollTo(0,homeScroll);
  }else if(folder){
    window.scrollTo(0,0);
  }
}
$('folder-home').addEventListener('click',()=>{homeScroll=window.scrollY;});
addEventListener('pageshow',refreshFolders);
document.addEventListener('visibilitychange',()=>{if(!document.hidden && !current)refreshFolders();});
// Never detach a running 2048 iframe; moving an iframe in the DOM also reloads it.
function keepRunning2048(frame){
  if(frame.dataset.gameId!=='2048')return false;
  try{
    const read=frame.contentWindow?.is2048AutoRunning;
    if(typeof read==='function')return read()===true;
    return sessionStorage.getItem('2048_autoplay_active_v1')==='1';
  }catch(error){return false;}
}
function createGameFrame(game,hidden=false){
  const frame=document.createElement('iframe');
  frame.dataset.gameId=game.id;
  frame.title=game.name;
  frame.src=game.src||'games/'+game.id+'/index.html'+(game.id==='tetris'?'?v=versus2':'');
  frame.allow='fullscreen; autoplay';
  frame.setAttribute('allowfullscreen','');
  frame.hidden=hidden;
  frame.onerror=()=>{if(waitingFrame===frame)clearGameLoading()};
  frame.onload=()=>{frame.dataset.loaded="yes";if(waitingFrame===frame)clearGameLoading();if(current?.id===game.id&&!frame.hidden)frame.contentWindow?.focus();};
  $('stage').append(frame);
  return frame;
}
function route(){
  const game=games.find(g=>g.id===location.hash.slice(1));
  if(game && game.id===current?.id)return;
  const wasPlaying=!!current;
  clearGameLoading();
  if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
  const stage=$('stage');
  let frame=null;
  for(const child of Array.from(stage.querySelectorAll('iframe'))){
    if(game&&child.dataset.gameId===game.id){frame=child;continue;}
    if(keepRunning2048(child)){child.hidden=true;continue;}
    child.remove();
  }
  current=game||null;
  $('lobby').hidden=!!game;
  $('player').hidden=!game;
  document.title=game?game.name+' / MINI GAMES':'MINI GAMES / Arcade';
  if(!game){
    const key=location.hash.startsWith('#folder/')?location.hash.slice(8):null;
    showFolder(key,wasPlaying);
    if(wasPlaying)refreshCounts();
    return;
  }
  window.setGameReport?.(game.name);
  const resumed=!!frame;
  if(!frame)frame=createGameFrame(game);
  frame.hidden=false;
  if(resumed)frame.contentWindow?.GameTutorial?.open(false);
  $('gameTitle').textContent=game.name;
  recordGameOpen(game.id);
  watchGameLoad(frame);
}
// Return via a real document reload, not by only hiding the game iframe.
$('back').onclick=()=>{
  if(returningToLobby||!current)return;
  returningToLobby=true;
  const key=history.state?.folder;
  const target=folders.has(key)?'#folder/'+key:'';
  const scroll=target?Math.max(0,Number(history.state?.scroll)||0):0;
  const next=new URL(location.href);
  next.hash=target;
  // The existing service worker recognizes this one-use cache buster and
  // revalidates the lobby online, falling back to its offline cache if needed.
  next.searchParams.set('_site_refresh',String(Date.now()));
  clearGameLoading();
  document.documentElement.classList.add('collection-loading');
  $('back').disabled=true;
  let replaced=false,navigated=false;
  try{history.replaceState({collectionReturn:true,scroll},'',next.href);replaced=true;}catch{}
  const navigate=()=>{
    if(navigated)return;
    navigated=true;
    clearTimeout(fallback);
    if(replaced)location.reload();
    else location.replace(next.href);
  };
  // Paint the loading screen before starting the navigation. The fallback
  // still navigates on devices that suppress animation frames.
  const fallback=setTimeout(navigate,220);
  const afterExit=()=>requestAnimationFrame(()=>requestAnimationFrame(navigate));
  if(document.fullscreenElement&&document.exitFullscreen){
    try{Promise.resolve(document.exitFullscreen()).catch(()=>{}).then(afterExit);}catch{afterExit();}
  }else afterExit();
};
$('reload').onclick=()=>{if(confirm('ゲームを再起動しますか？未保存の進行は失われます。')){clearGameLoading();const frame=Array.from($('stage').querySelectorAll('iframe')).find(f=>!f.hidden&&f.dataset.gameId===current?.id);if(frame){delete frame.dataset.loaded;watchGameLoad(frame);frame.src=frame.src}}};$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if($('player').requestFullscreen)await $('player').requestFullscreen();else $('fullscreen').textContent='このブラウザでは非対応'}catch{$('fullscreen').textContent='全画面にできません'}};addEventListener('hashchange',route);
// Only route outer-frame arrow keys while Tetris is the active game.
addEventListener('keydown',e=>{
  if(current?.id!=='tetris'||e.defaultPrevented)return;
  const frame=$('stage').querySelector('iframe[data-game-id="tetris"]:not([hidden])');
  try{frame?.contentWindow?.handleTetrisHubKey?.(e);}catch(error){}
},{passive:false});
addEventListener('pagehide',clearGameLoading);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearGameLoading();});

route();
if(!current&&history.state?.collectionReturn){
  const scroll=Math.max(0,Number(history.state.scroll)||0);
  try{history.replaceState(null,'',location.href);}catch{}
  requestAnimationFrame(()=>window.scrollTo(0,scroll));
}
// The new document has built the lobby; remove its loading screen without
// waiting for optional thumbnails, counters or other background requests.
document.documentElement.classList.remove('collection-loading');
if(!current)refreshCounts();
try{
  if(sessionStorage.getItem('2048_autoplay_active_v1')==='1'&&current?.id!=='2048'&&
     !Array.from($('stage').querySelectorAll('iframe')).some(f=>f.dataset.gameId==='2048')){
    const game=games.find(g=>g.id==='2048');
    if(game)createGameFrame(game,true);
  }
}catch(error){}
if('serviceWorker' in navigator&&window.isSecureContext){
  navigator.serviceWorker.register(new URL('offline-2048-sw.js',document.baseURI)).catch(()=>{});
}


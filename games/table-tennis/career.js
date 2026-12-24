(function(root){'use strict';
const styles=['攻撃型','カットマン','守備型','回転特化型','速攻型','戦術型','オールラウンド型'];
// Real athlete identities are a static December 2026 men's singles reference roster.
 // Match rankings are simulated; the ITTF ranking is not modified or represented as live.
 const sourceRoster=[
["松島 輝空","Sora Matsushima","日本","JPN",8092],
["王楚欽","Wang Chuqin","中国","CHN",1980],
["フェリックス・ルブラン","Félix Lebrun","フランス","FRA",6992],
["張本 智和","Tomokazu Harimoto","日本","JPN",250],
["ウーゴ・カルデラノ","Hugo Calderano","ブラジル","BRA",134],
["林昀儒","Lin Yun-Ju","台湾","TPE",1898],
["トルルス・モーレゴード","Truls Möregårdh","スウェーデン","SWE",416],
["張禹珍","Jang Woojin","韓国","KOR",114],
["戸上 隼輔","Shunsuke Togami","日本","JPN",500],
["アレクシス・ルブラン","Alexis Lebrun","フランス","FRA",2128],
["林詩棟","Lin Shidong","中国","CHN",8663],
["パトリック・フランチスカ","Patrick Franziska","ドイツ","GER",121],
["Wen Ruibo","Wen Ruibo","中国","CHN",14168],
["Zhou Qihao","Zhou Qihao","中国","CHN",3634],
["邱党","Dang Qiu","ドイツ","GER",283],
["Darko Jorgić","Darko Jorgić","スロベニア","SLO",188],
["Oh Junsung","Oh Junsung","韓国","KOR",5422],
["Anders Lind","Anders Lind","デンマーク","DEN",434],
["Vladimir Sidorenko","Vladimir Sidorenko","ロシア","RUS",394],
["篠塚 大登","Hiroto Shinozuka","日本","JPN",5043],
["ドミトリ・オフチャロフ","Dimitrij Ovtcharov","ドイツ","GER",40],
["Thibault Poret","Thibault Poret","フランス","FRA",5871],
["Flavien Coton","Flavien Coton","フランス","FRA",9500],
["Chen Yuanyu","Chen Yuanyu","中国","CHN",6237],
["Kanak Jha","Kanak Jha","米国","USA",342],
["Elias Ranefur","Elias Ranefur","スウェーデン","SWE",1875],
["Tomislav Pucar","Tomislav Pucar","クロアチア","CRO",178],
["Anton Källberg","Anton Källberg","スウェーデン","SWE",152],
["Omar Assar","Omar Assar","エジプト","EGY",116],
["Kuo Guan-Hong","Kuo Guan-Hong","台湾","TPE",12828],
["Lim Jonghoon","Lim Jonghoon","韓国","KOR",184],
["Feng Yi-Hsin","Feng Yi-Hsin","台湾","TPE",629],
["宇田 幸矢","Yukiya Uda","日本","JPN",264],
["梁靖崑","Liang Jingkun","中国","CHN",2093],
["シモン・ゴズィ","Simon Gauzy","フランス","FRA",109],
["Park Ganghyeon","Park Ganghyeon","韓国","KOR",267],
["Wim Verdonschot","Wim Verdonschot","ドイツ","GER",12817],
["ベネディクト・デューダ","Benedikt Duda","ドイツ","GER",162],
["João Geraldo","João Geraldo","ポルトガル","POR",131],
["An Jaehyun","An Jaehyun","韓国","KOR",1877],
["Li Tianyang","Li Tianyang","中国","CHN",18649],
["Xiang Peng","Xiang Peng","中国","CHN",7047],
["黄鎮廷","Wong Chun Ting","香港","HKG",65],
["Lubomír Jančařík","Lubomír Jančařík","チェコ","CZE",136],
["Manush Shah","Manush Shah","インド","IND",738],
["Finn Luu","Finn Luu","オーストラリア","AUS",5289],
["Manav Thakkar","Manav Thakkar","インド","IND",497],
["吉村 真晴","Maharu Yoshimura","日本","JPN",69],
["Andre Bertelsmeier","Andre Bertelsmeier","ドイツ","GER",12488],
["吉山 僚一","Ryoichi Yoshiyama","日本","JPN",8222],
["Kristian Karlsson","Kristian Karlsson","スウェーデン","SWE",110],
["Jonathan Groth","Jonathan Groth","デンマーク","DEN",113],
["Nicholas Lum","Nicholas Lum","オーストラリア","AUS",5420],
["Cédric Nuytinck","Cédric Nuytinck","ベルギー","BEL",171],
["Csaba András","Csaba András","ハンガリー","HUN",782],
["Youssef Abdelaziz","Youssef Abdelaziz","エジプト","EGY",484],
["Guilherme Teodoro","Guilherme Teodoro","ブラジル","BRA",696],
["Huang Youzheng","Huang Youzheng","中国","CHN",8661],
["Tom Jarvis","Tom Jarvis","イングランド","ENG",454],
["Kirill Gerassimenko","Kirill Gerassimenko","カザフスタン","KAZ",223],
["Adrien Rassenfosse","Adrien Rassenfosse","ベルギー","BEL",827],
["川上 流星","Ryuusei Kawakami","日本","JPN",10601],
["Leo De Nodrest","Leo De Nodrest","フランス","FRA",555],
["Álvaro Robles","Álvaro Robles","スペイン","ESP",177],
["方博","Fang Bo","カザフスタン","KAZ",47],
["Iulian Chiriță","Iulian Chiriță","ルーマニア","ROU",5306],
["Andrej Gaćina","Andrej Gaćina","クロアチア","CRO",58],
["Kang Dongsoo","Kang Dongsoo","韓国","KOR",2866],
["Deni Kožul","Deni Kožul","スロベニア","SLO",339],
["Joe Seyfried","Joe Seyfried","フランス","FRA",321],
["Baldwin Chan","Baldwin Chan","香港","HKG",5260],
["Darius Movileanu","Darius Movileanu","ルーマニア","ROU",5666],
["Mehdi Bouloussa","Mehdi Bouloussa","アルジェリア","ALG",257],
["Evgeny Tikhonov","Evgeny Tikhonov","ロシア","RUS",8169],
["Yuan Licen","Yuan Licen","中国","CHN",4830],
["Sathiyan Gnanasekaran","Sathiyan Gnanasekaran","インド","IND",224],
["Ankur Bhattacharjee","Ankur Bhattacharjee","インド","IND",12099],
["Nikita Artemenko","Nikita Artemenko","ロシア","RUS",868],
["Park Gyuhyeon","Park Gyuhyeon","韓国","KOR",5421],
["Miłosz Redzimski","Miłosz Redzimski","ポーランド","POL",6611],
["Vladislav Ursu","Vladislav Ursu","モルドバ","MDA",752],
["Kwon Hyuk","Kwon Hyuk","韓国","KOR",6624],
["Ľubomír Pištej","Ľubomír Pištej","スロバキア","SVK",87],
["マルコス・フレイタス","Marcos Freitas","ポルトガル","POR",53],
["Yuta Tanaka","Yuta Tanaka","日本","JPN",376],
["Chen Junsong","Chen Junsong","中国","CHN",14181],
["Yang Wang","Yang Wang","スロバキア","SVK",120],
["Izaac Quek","Izaac Quek","シンガポール","SGP",5731],
["Alexis Kouraichi","Alexis Kouraichi","フランス","FRA",7322],
["Ricardo Walther","Ricardo Walther","ドイツ","GER",147],
["Kazuki Hamada","Kazuki Hamada","日本","JPN",5041],
["Kay Stumper","Kay Stumper","ドイツ","GER",726],
["John Oyebode","John Oyebode","イタリア","ITA",841],
["Eduard Ionescu","Eduard Ionescu","ルーマニア","ROU",5865],
["木造 勇人","Yuto Kizukuri","日本","JPN",196],
["Hwan Bae","Hwan Bae","オーストラリア","AUS",6617],
["Lilian Bardet","Lilian Bardet","フランス","FRA",2016],
["Tiago Apolónia","Tiago Apolónia","ポルトガル","POR",54],
["Ivor Ban","Ivor Ban","クロアチア","CRO",4845],
["Horacio Cifuentes","Horacio Cifuentes","アルゼンチン","ARG",295],
["Jules Rolland","Jules Rolland","フランス","FRA",514],
["Chang Yu-An","Chang Yu-An","台湾","TPE",9469],
["Rogelio Castro","Rogelio Castro","メキシコ","MEX",8523],
["Snehit Suravajjula","Snehit Suravajjula","インド","IND",2353],
["マティアス・ファルク","Mattias Falck","スウェーデン","SWE",118],
["クアドリ・アルナ","Quadri Aruna","ナイジェリア","NGR",115],
["Borgar Haug","Borgar Haug","ノルウェー","NOR",944],
["Emanuel Otalvaro","Emanuel Otalvaro","コロンビア","COL",11952],
["Payas Jain","Payas Jain","インド","IND",1011],
["Aditya Sareen","Aditya Sareen","オーストラリア","AUS",12786],
["Xue Fei","Xue Fei","中国","CHN",1981],
["Harmeet Desai","Harmeet Desai","インド","IND",179],
["Lam Siu Hang","Lam Siu Hang","香港","HKG",219],
["Jo Yokotani","Jo Yokotani","日本","JPN",4958],
["Esteban Dorr","Esteban Dorr","フランス","FRA",5044],
["Luka Mladenovic","Luka Mladenovic","ルクセンブルク","LUX",441],
["Eugene Wang","Eugene Wang","カナダ","CAN",132],
["Gustavo Gómez","Gustavo Gómez","チリ","CHI",303],
["Edward Ly","Edward Ly","カナダ","CAN",4821],
["Xu Yingbin","Xu Yingbin","中国","CHN",2466],
["Marek Badowski","Marek Badowski","ポーランド","POL",426],
["Hung Jing-Kai","Hung Jing-Kai","台湾","TPE",13201],
["Connor Green","Connor Green","イングランド","ENG",9293],
["Samuel Walker","Samuel Walker","イングランド","ENG",182],
["Dean Shu","Dean Shu","ニュージーランド","NZL",988],
["Wassim Essid","Wassim Essid","チュニジア","TUN",7474],
["Pang Koen","Pang Koen","シンガポール","SGP",756],
["及川 瑞基","Mizuki Oikawa","日本","JPN",187],
["Hung Che-Yen","Hung Che-Yen","台湾","TPE",14827],
["Maciej Kubik","Maciej Kubik","ポーランド","POL",950],
["Filip Zeljko","Filip Zeljko","クロアチア","CRO",261],
["Alberto Miño","Alberto Miño","エクアドル","ECU",265],
["Alan Kurmangaliyev","Alan Kurmangaliyev","カザフスタン","KAZ",8854],
["Sun Yang","Sun Yang","中国","CHN",14292],
["Dimitrije Levajac","Dimitrije Levajac","セルビア","SRB",808],
["Badr Mostafa","Badr Mostafa","エジプト","EGY",5609],
["Denis Ivonin","Denis Ivonin","ロシア","RUS",498],
["リアム・ピッチフォード","Liam Pitchford","イングランド","ENG",124],
["Andreas Levenko","Andreas Levenko","オーストリア","AUT",350],
["Timothy Choi","Timothy Choi","ニュージーランド","NZL",13240],
["Florian Bourrassaud","Florian Bourrassaud","フランス","FRA",863],
["Stéphane Ouaiche","Stéphane Ouaiche","アルジェリア","ALG",155],
["Matteo Mutti","Matteo Mutti","イタリア","ITA",603],
["Leonardo Iizuka","Leonardo Iizuka","ブラジル","BRA",9800],
["Juan Perez","Juan Perez","スペイン","ESP",5753],
["Noshad Alamiyan","Noshad Alamiyan","イラン","IRI",181],
["Panagiotis Gionis","Panagiotis Gionis","ギリシャ","GRE",57],
["Angel Naranjo","Angel Naranjo","プエルトリコ","PUR",6026],
["Cedric Meissner","Cedric Meissner","ドイツ","GER",655],
["Martin Allegro","Martin Allegro","ベルギー","BEL",276],
["Fanbo Meng","Fanbo Meng","ドイツ","GER",652],
["Niagol Stoyanov","Niagol Stoyanov","イタリア","ITA",193],
["João Monteiro","João Monteiro","ポルトガル","POR",55],
["Vincent Picard","Vincent Picard","フランス","FRA",706],
["August Xiao","August Xiao","ニュージーランド","NZL",13434],
["Abdel-Kader Salifou","Abdel-Kader Salifou","ベナン","BEN",1870],
["Yuhi Sakai","Yuhi Sakai","日本","JPN",13183],
["Akash Pal","Akash Pal","インド","IND",8660],
["吉村 和弘","Kazuhiro Yoshimura","日本","JPN",197],
["Ovidiu Ionescu","Ovidiu Ionescu","ルーマニア","ROU",138],
["Hsu Hsien-Chia","Hsu Hsien-Chia","台湾","TPE",10644],
["Nandan Naresh","Nandan Naresh","米国","USA",6382],
["Yiu Kwan To","Yiu Kwan To","香港","HKG",5139],
["Yashansh Malik","Yashansh Malik","インド","IND",5266],
["Mihai Bobocica","Mihai Bobocica","イタリア","ITA",164],
["Choi Jiwook","Choi Jiwook","韓国","KOR",12646],
["Josh Chua","Josh Chua","シンガポール","SGP",4960],
["Andrei Putuntica","Andrei Putuntica","モルドバ","MDA",491],
["Diego Lillo","Diego Lillo","スペイン","ESP",7843],
["Ylane Batix","Ylane Batix","カメルーン","CMR",11911],
["Li Hechen","Li Hechen","中国","CHN",14171],
["Benyamin Faraji","Benyamin Faraji","イラン","IRI",12563],
["Daniel Habesohn","Daniel Habesohn","オーストリア","AUT",150],
["Dmitrii Vinogradov","Dmitrii Vinogradov","ロシア","RUS",9150],
["Kim Gaon","Kim Gaon","韓国","KOR",8217],
["Andrei Istrate","Andrei Istrate","ルーマニア","ROU",5493],
["İbrahim Gündüz","İbrahim Gündüz","トルコ","TUR",378],
["Tiago Abiodun","Tiago Abiodun","ポルトガル","POR",8961],
["Abdullah Yiğenler","Abdullah Yiğenler","トルコ","TUR",527],
["Lin Chin-Ting","Lin Chin-Ting","台湾","TPE",13146],
["Mohamed Elbeiali","Mohamed Elbeiali","エジプト","EGY",222],
["Sid Naresh","Sid Naresh","米国","USA",6035],
["Romain Brard","Romain Brard","フランス","FRA",7705],
["U Tae Ryong","U Tae Ryong","北朝鮮","PRK",6174],
["Ri Jong Sik","Ri Jong Sik","北朝鮮","PRK",6185],
["Daniel Berzosa","Daniel Berzosa","スペイン","ESP",7142],
["Robert Gardos","Robert Gardos","オーストリア","AUT",85],
["Lee Seungsoo","Lee Seungsoo","韓国","KOR",12777],
["Santiago Lorenzo","Santiago Lorenzo","アルゼンチン","ARG",5144],
["Satoshi Aida","Satoshi Aida","日本","JPN",2581],
["Jakub Dyjas","Jakub Dyjas","ポーランド","POL",122],
["Lin Yen-Chun","Lin Yen-Chun","台湾","TPE",5198],
["Lim Yunoh","Lim Yunoh","韓国","KOR",10655],
["Tang Yiren","Tang Yiren","中国","CHN",14944],
["Ibrahima Diaw","Ibrahima Diaw","デンマーク","DEN",4893],
["Jishan Liang","Jishan Liang","米国","USA",2605],
["Yang Hao-Jen","Yang Hao-Jen","台湾","TPE",13476],
["Felipe Doti Arado","Felipe Doti Arado","ブラジル","BRA",12031],
["Kao Cheng-Jui","Kao Cheng-Jui","台湾","TPE",6600],
["Amirreza Abbasi","Amirreza Abbasi","マルタ","MLT",5178],
["Mateusz Zalewski","Mateusz Zalewski","ポーランド","POL",7900],
["Zhou Guanhong","Zhou Guanhong","中国","CHN",15741],
["Jang Seongil","Jang Seongil","韓国","KOR",5253],
["Nikhil Kumar","Nikhil Kumar","米国","USA",844],
["Görkem Öcal","Görkem Öcal","トルコ","TUR",12517],
["Maksim Grebnev","Maksim Grebnev","ロシア","RUS",563],
["Marcelo Aguirre","Marcelo Aguirre","パラグアイ","PAR",273],
["Simeon Martin","Simeon Martin","カナダ","CAN",11041],
["Mudit Dani","Mudit Dani","インド","IND",848],
["Norbert Tauler","Norbert Tauler","スペイン","ESP",5667],
["Li Ki Ho","Li Ki Ho","香港","HKG",14135],
["Abhinandh Pradhivadhi","Abhinandh Pradhivadhi","インド","IND",12104],
["Remi Betelu","Remi Betelu","フランス","FRA",17937],
["Olajide Omotayo","Olajide Omotayo","ナイジェリア","NGR",695],
["Ádám Szudi","Ádám Szudi","ハンガリー","HUN",253],
["Steffen Mengel","Steffen Mengel","ドイツ","GER",129],
["Tobias Rasmussen","Tobias Rasmussen","デンマーク","DEN",300],
["Danilo Faso","Danilo Faso","イタリア","ITA",9731],
["Stepan Brhel","Stepan Brhel","チェコ","CZE",6990],
["Sarthak Arya","Sarthak Arya","インド","IND",12655],
["Ariinui Pambrun","Ariinui Pambrun","タヒチ","PYF",18623],
["Eli Ho","Eli Ho","ニュージーランド","NZL",14981],
["Alfred Dela Pena","Alfred Dela Pena","ニュージーランド","NZL",5945],
["Sultan Agunbiade","Sultan Agunbiade","ナイジェリア","NGR",19045],
["Mahmoud Helmy","Mahmoud Helmy","エジプト","EGY",891],
["Jeremy Dey","Jeremy Dey","ニューカレドニア","NCL",816],
["Woo Hyeonggyu","Woo Hyeonggyu","韓国","KOR",2316],
["Jakub Zelinka","Jakub Zelinka","スロバキア","SVK",780],
["David Szantosi","David Szantosi","ハンガリー","HUN",6991],
["Antoine Noirault","Antoine Noirault","フランス","FRA",11892],
["Priyanuj Bhattacharyya","Priyanuj Bhattacharyya","インド","IND",12647],
["Denis Dorcescu","Denis Dorcescu","フランス","FRA",5051],
["Balazs Lei","Balazs Lei","ハンガリー","HUN",9410],
["Ham Yu Song","Ham Yu Song","北朝鮮","PRK",4920],
["Hugo Deschamps","Hugo Deschamps","フランス","FRA",5713],
["Martin Buch","Martin Buch","デンマーク","DEN",1057],
["Fabio Rakotoarimanana","Fabio Rakotoarimanana","マダガスカル","MAD",5076],
["Ma Yeongmin","Ma Yeongmin","韓国","KOR",13584],
["Laurens Devos","Laurens Devos","ベルギー","BEL",643],
["Kwan Man Ho","Kwan Man Ho","香港","HKG",377],
["Rafael De Las Heras","Rafael De Las Heras","スペイン","ESP",5917],
["Maxime Antoine Michard","Maxime Antoine Michard","フランス","FRA",20125],
["Maheidine Bella","Maheidine Bella","アルジェリア","ALG",13015],
["Marius Benchat","Marius Benchat","モロッコ","MAR",8962],
["Antoine Razafinarivo","Antoine Razafinarivo","マダガスカル","MAD",14039],
["Ali Alkhadrawi","Ali Alkhadrawi","サウジアラビア","KSA",356],
["Adam Klajber","Adam Klajber","スロバキア","SVK",5268],
["Horia Stefan Ursut","Horia Stefan Ursut","ルーマニア","ROU",5480],
["Eusebio Vos","Eusebio Vos","チリ","CHI",7333],
["Iskender Kharki","Iskender Kharki","カザフスタン","KAZ",5390],
["Luke Abrahams","Luke Abrahams","南アフリカ","RSA",4321],
["Jean Pierre Bayala","Jean Pierre Bayala","コートジボワール","CIV",7555],
["Hiromu Kobayashi","Hiromu Kobayashi","日本","JPN",654],
["Hayate Suzuki","Hayate Suzuki","日本","JPN",5711],
["Lev Katsman","Lev Katsman","ロシア","RUS",530],
["Tom Schweiger","Tom Schweiger","ドイツ","GER",9501],
["Nicolas Burgos","Nicolas Burgos","チリ","CHI",5046],
["Simon Ebode","Simon Ebode","カメルーン","CMR",11915],
["Marcos Madrid","Marcos Madrid","メキシコ","MEX",228],
["Bojan Tokić","Bojan Tokić","スロベニア","SLO",79],
["Steven Moreno","Steven Moreno","プエルトリコ","PUR",11795],
["Cho Seungmin","Cho Seungmin","韓国","KOR",1979],
["Adrian Perez","Adrian Perez","キューバ","CUB",7991],
["Clément Laine-Campino","Clément Laine-Campino","ポルトガル","POR",14419],
["Mael Van Dessel","Mael Van Dessel","ルクセンブルク","LUX",8287],
["Miguel Pantoja","Miguel Pantoja","スペイン","ESP",6619],
["Ioannis Sgouropoulos","Ioannis Sgouropoulos","ギリシャ","GRE",499],
["Matthew Kuti","Matthew Kuti","ナイジェリア","NGR",13014],
["Abdulaziz Bu Shulaybi","Abdulaziz Bu Shulaybi","サウジアラビア","KSA",809],
["Uros Ninkovic","Uros Ninkovic","セルビア","SRB",10637],
["吉山 和希","Kazuki Yoshiyama","日本","JPN",8452],
["Felipe Olivares","Felipe Olivares","チリ","CHI",263],
["Botond Varga","Botond Varga","ハンガリー","HUN",10579],
["Navid Shams","Navid Shams","イラン","IRI",5200],
["Albert Vilardell","Albert Vilardell","スペイン","ESP",5638],
["Gabrielius Camara","Gabrielius Camara","オランダ","NED",6665],
["Oh Seunghwan","Oh Seunghwan","韓国","KOR",10626],
["Sanil Shetty","Sanil Shetty","インド","IND",294],
["Maciej Kołodziejczyk","Maciej Kołodziejczyk","オーストリア","AUT",659],
["Thitaphat Preechayan","Thitaphat Preechayan","タイ","THA",13010],
["Thiago Monteiro","Thiago Monteiro","ブラジル","BRA",203],
["Abdoulmadjid Tchassama","Abdoulmadjid Tchassama","トーゴ","TOG",18982],
["Ma Jinbao","Ma Jinbao","米国","USA",6020],
["Tsai Tien-Yu","Tsai Tien-Yu","台湾","TPE",14777],
["Mykhailo Lovha","Mykhailo Lovha","スロバキア","SVK",11598],
["Francisco Sanchi","Francisco Sanchi","アルゼンチン","ARG",474],
["Remi Chambet-Weil","Remi Chambet-Weil","オランダ","NED",7350],
["Chuang Chia-Chuan","Chuang Chia-Chuan","台湾","TPE",8445],
["Cho Daeseong","Cho Daeseong","韓国","KOR",653],
["Carlos Rios","Carlos Rios","ベネズエラ","VEN",12395],
["Jash Modi","Jash Modi","インド","IND",6623],
["Yuta Ito","Yuta Ito","日本","JPN",16273],
["Samuel Arpas","Samuel Arpas","スロバキア","SVK",8888],
["Lee Hyeonho","Lee Hyeonho","韓国","KOR",13305],
["Kenji Morin","Kenji Morin","タヒチ","PYF",22019],
["Chetan Nathoo","Chetan Nathoo","南アフリカ","RSA",10710],
["Yoan Velichkov","Yoan Velichkov","ブルガリア","BUL",12167],
["Ondřej Květoň","Ondřej Květoň","チェコ","CZE",5329],
["Ramon Vila","Ramon Vila","ドミニカ共和国","DOM",10384]
 ];
 const initialElo=id=>id===0?1000:950+(id*41%650);
 const athleteIds=Array.from({length:299},(_,i)=>i+1).sort((a,b)=>initialElo(b)-initialElo(a)||a-b);
 // Seed two photographed players into the initial group (within a few places of
 // their reference rank) without touching the IDs, Elo, event field or progression.
 for(const [a,b] of [[275,281],[296,289]])[athleteIds[a-1],athleteIds[b-1]]=[athleteIds[b-1],athleteIds[a-1]];
 const athleteIndex=new Map(athleteIds.map((id,i)=>[id,i]));
 function athlete(id){const n=athleteIndex.get(id);if(n===undefined)return null;const [name,latin,country,code,profileId]=sourceRoster[n];return {name,latin,country,code,profileUrl:'https://tabletennis-reference.com/player/detail/'+profileId,referenceRank:n+1};}
 function applyAthlete(p){const real=athlete(p.id);if(real){p.name=real.name;p.country=real.country;}return p;}

const calendar=Array.from({length:13},(_,i)=>({id:i,week:1+i*4,name:i===12?'世界選手権':i%4===3?'国際オープン':i%4===2?'全国選手権':i%4===1?'国内オープン':'地方チャレンジ',tier:i===12?3:i%4===3?2:i%4===2?1:0,points:[120,300,800,1800][i===12?3:i%4===3?2:i%4===2?1:0]}));
function roster(){return Array.from({length:300},(_,i)=>applyAthlete({id:i,name:i===0?'あなた':'',country:i===0?'日本':'',style:i%7,skill:i===0?48:38+(i*37%60),reaction:.10+(i*13%16)/100,weak:i%3-1,tech:i%4,rival:i===0?1:((i+16)%299)+1,elo:initialElo(i),wins:0,losses:0,titles:0,results:[]}));}
const milestones=[[1,"世界王者"],[3,"王座挑戦者"],[10,"世界トップ10"],[50,"世界の強豪"],[100,"国際選手"],[200,"注目選手"],[300,"新人"]];
const titleFor=rank=>milestones.find(([limit])=>rank<=limit)?.[1]||"新人";
const nextMilestone=rank=>milestones.filter(([limit])=>limit<rank).at(-1)||null;
const honorsDefault=()=>({firstMatches:0,firstSeason:0,firstWeek:0,bestDefense:0,defenseStreak:0,totalDefenses:0,reigns:0,legacyChampion:false});
function fresh(){return {version:3,season:1,week:1,rng:39273,players:roster(),event:null,match:null,history:[],meetings:[],bestRank:276,champions:[],honors:honorsDefault()};}
function load(raw){if(!raw)return fresh();const d=typeof raw==='string'?JSON.parse(raw):raw;if(d.version!==3||!Number.isSafeInteger(d.season)||d.season<1||!Number.isSafeInteger(d.week)||d.week<1||!Array.isArray(d.players)||d.players.length!==300||!Number.isSafeInteger(d.rng))throw Error('ツアー保存形式');for(let i=0;i<300;i++){const p=d.players[i];if(p.id!==i||!Number.isFinite(p.elo)||!Array.isArray(p.results)||p.results.length>100||p.results.some(x=>!Number.isFinite(x.points)||x.points<0||!Number.isSafeInteger(x.week)))throw Error('ランキング保存値');}if(!Array.isArray(d.history)||d.history.length>120||!Array.isArray(d.meetings)||d.meetings.length>200||!Array.isArray(d.champions)||d.champions.length>100)throw Error('ツアー履歴');if(d.event){const e=d.event;if(!['groups','knockout','repechage','title','defense'].includes(e.phase)||!Number.isInteger(e.opponent)||e.opponent<1||e.opponent>299||!Array.isArray(e.groups)||e.groups.length!==4||e.groups.some(g=>!Array.isArray(g)||g.length!==4||g.some(id=>!Number.isInteger(id)||id<0||id>299))||!Array.isArray(e.bracket)||!Array.isArray(e.played))throw Error('大会保存値');}const saved=JSON.parse(JSON.stringify(d));saved.players.forEach(applyAthlete);for(const champion of saved.champions){const real=athlete(champion.id);if(real)champion.name=real.name;}const h=honorsDefault();for(const key of Object.keys(h)){const n=saved.honors?.[key];if(key==='legacyChampion')h[key]=n===true||(!saved.honors&&saved.bestRank===1);else if(Number.isSafeInteger(n)&&n>=0)h[key]=n;}saved.honors=h;return saved;}
function create(raw){let s=load(raw);
const random=()=>{let x=s.rng|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296;};
const points=p=>p.results.filter(x=>s.week-x.week<52).reduce((a,b)=>a+b.points,0);
const ranking=()=>s.players.slice().sort((a,b)=>b.elo-a.elo||points(b)-points(a)||a.id-b.id);
const rank=()=>ranking().findIndex(p=>p.id===0)+1;
function award(id,n){if(n>0)s.players[id].results.push({week:s.week,points:Math.round(n)});s.players[id].results=s.players[id].results.filter(x=>s.week-x.week<52).slice(-60);}
function result(a,b,winner,weight=1){const p=s.players[a],q=s.players[b],won=winner===a;p.wins+=won?1:0;p.losses+=won?0:1;q.wins+=won?0:1;q.losses+=won?1:0;const expected=1/(1+10**((q.elo-p.elo)/400)),delta=18*weight*((won?1:0)-expected);p.elo+=delta;q.elo-=delta;return winner;}
function cpu(a,b){const p=s.players[a],q=s.players[b],strength=(p.skill-q.skill)/65+(p.elo-q.elo)/650+(p.style===(q.style+1)%7?.13:0);return result(a,b,random()<1/(1+Math.exp(-strength))?a:b);}
function shuffle(values){for(let i=values.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[values[i],values[j]]=[values[j],values[i]];}return values;}
function background(){
 const entrants=shuffle(s.players.slice(1).map(p=>p.id));
 for(let at=0;at<entrants.length;at+=16){let field=entrants.slice(at,at+16),round=0;while(field.length>1){const next=[];for(let i=0;i<field.length;i+=2){if(field[i+1]===undefined){next.push(field[i]);continue;}const winner=cpu(field[i],field[i+1]);award(winner,15*(round+1));next.push(winner);}field=next;round++;}if(field.length){award(field[0],60);s.players[field[0]].titles++;}}
 for(const p of s.players)p.results=p.results.filter(x=>s.week-x.week<52);
}
function advance(week){const old=Math.floor((s.week-1)/52);s.week=week;const season=Math.floor((week-1)/52);if(season>old){const champion=ranking()[0];s.champions.push({season:old+1,id:champion.id,name:champion.name});s.champions=s.champions.slice(-100);}s.season=season+1;}
function nextEvent(){const pos=(s.week-1)%52;return calendar.find(e=>e.week>=pos+1)||calendar[0];}
function eligible(e){return e.tier<2||rank()<=(e.tier===3?10:100);}
function choose(id){if(s.event)return s.event;const order=ranking(),currentRank=rank();if(currentRank<=3){const defense=currentRank===1,opponent=defense?order[1+Math.floor(random()*4)].id:order[0].id;s.event={id:-1,name:defense?'世界王座防衛戦':'世界王座挑戦戦',tier:3,points:1800,phase:defense?'defense':'title',groups:[[0,opponent,1,2],[1,2,3,4],[5,6,7,8],[9,10,11,12]],groupWins:{},played:[],round:0,wins:0,losses:0,bracket:[],opponent,rival:opponent};return s.event;}let e=calendar.find(e=>e.id===id)||nextEvent();if(!eligible(e))return null;const cycle=Math.floor((s.week-1)/52),date=cycle*52+e.week;advance(date<s.week?date+52:date);
 // Seed each new tournament near the player's current rank, with a stronger
 // field in higher-tier events. The saved field of an in-progress event is unchanged.
 const orderedOpponents=ranking().filter(p=>p.id!==0),poolSize=[58,54,44,36][e.tier];
 const center=rank()-[0,18,36,64][e.tier],start=Math.max(0,Math.min(orderedOpponents.length-poolSize,Math.round(center-1-poolSize/2)));
 const rival=orderedOpponents[Math.max(0,currentRank-2)].id;const pool=currentRank<=10?orderedOpponents.slice(0,24):orderedOpponents.slice(start,start+poolSize);const field=[0,rival,...shuffle(pool.filter(p=>p.id!==rival)).slice(0,14).map(p=>p.id)];
 // Four seeded groups, and only results from actual played/simulated matches determine qualification.
 const positions=new Map(ranking().map((p,i)=>[p.id,i]));
 const ordered=field.slice().sort((a,b)=>positions.get(a)-positions.get(b));
 const groups=Array.from({length:4},()=>[]);ordered.forEach((id,i)=>{const row=Math.floor(i/4),g=row%2?3-i%4:i%4;groups[g].push(id);});
 const playerGroup=groups.findIndex(g=>g.includes(0));[groups[0],groups[playerGroup]]=[groups[playerGroup],groups[0]];
 if(!groups[0].includes(rival)){const gi=groups.findIndex(g=>g.includes(rival)),ri=groups[gi].indexOf(rival),pi=groups[0].findIndex(id=>id!==0);[groups[gi][ri],groups[0][pi]]=[groups[0][pi],groups[gi][ri]];}
 groups[0]=[0,rival,...groups[0].filter(id=>id!==0&&id!==rival)];
 s.event={rival,id:e.id,name:e.name,tier:e.tier,points:e.points,phase:'groups',groups,groupWins:Object.fromEntries(field.map(id=>[id,0])),played:[],round:0,wins:0,losses:0,bracket:[],opponent:groups[0].find(id=>id!==0),seeded:rank()<=8};return s.event;
}
function close(won){const e=s.event;if(!e)return;const reward=won?e.points:Math.round(e.points*Math.min(.35,.06*e.wins));award(0,reward);if(won)s.players[0].titles++;
 s.history.push({season:s.season,week:s.week,event:e.name,won,wins:e.wins,losses:e.losses,points:reward});s.history=s.history.slice(-120);
 advance(s.week+4);background();
 s.event=null;s.match=null;
}
function playoff(bracket){const e=s.event;e.phase='knockout';e.bracket=bracket;e.round=0;const at=bracket.indexOf(0);if(at<0){close(false);return;}if(at%2){[bracket[at],bracket[at-1]]=[bracket[at-1],bracket[at]];}e.opponent=bracket[bracket.indexOf(0)^1];}
function qualify(){const e=s.event;
 for(let g=0;g<4;g++){const group=e.groups[g];for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)if(group[i]!==0&&group[j]!==0)e.groupWins[cpu(group[i],group[j])]++;}
 const sorted=e.groups.map(g=>g.slice().sort((a,b)=>e.groupWins[b]-e.groupWins[a]||s.players[b].elo-s.players[a].elo));const place=sorted[0].indexOf(0);
 if(place===3){close(false);return;}
 // Group winners receive a seeded bye. Seconds and thirds earn their quarterfinal place on court.
 const pairs=sorted.map((g,i)=>[g[1],sorted[(i+1)%4][2]]),revival=[];let rival=null;
 for(const pair of pairs){if(pair.includes(0)){rival=pair.find(id=>id!==0);revival.push(0);}else revival.push(cpu(...pair));}
 const bracket=sorted.flatMap((g,i)=>[g[0],revival[i]]);
 if(place===0)playoff(bracket);else{e.phase='repechage';e.bracket=bracket;e.opponent=rival;}

}
function submit(won){const e=s.event;if(!e)return false;const oldRank=rank(),oldPhase=e.phase;const opponent=e.opponent;s.promotionBlocked=false;const gain=won&&oldRank<=100&&e.tier<2?(e.tier===0?.42:.68):1;result(0,opponent,won?0:opponent,gain);e.wins+=won?1:0;e.losses+=won?0:1;
 s.meetings.push({season:s.season,week:s.week,opponent,won});s.meetings=s.meetings.slice(-200);s.match=null;
 if(oldPhase==='title'||oldPhase==='defense'){close(won);const top=Math.max(...s.players.slice(1).map(p=>p.elo));if(won)s.players[0].elo=Math.max(s.players[0].elo,top+.1);else if(oldPhase==='defense')s.players[opponent].elo=Math.max(s.players[opponent].elo,top,s.players[0].elo)+.1;}
 else if(e.phase==='groups'){e.groupWins[won?0:opponent]++;e.played.push(opponent);const next=e.groups[0].find(id=>id!==0&&!e.played.includes(id));if(next!==undefined)e.opponent=next;else qualify();}
 else if(e.phase==='repechage'){if(won)playoff(e.bracket);else close(false);}
 else if(!won)close(false);
 else {const winners=[];for(let i=0;i<e.bracket.length;i+=2){const a=e.bracket[i],b=e.bracket[i+1];winners.push(a===0||b===0?0:cpu(a,b));}if(winners.length===1)close(true);else {e.bracket=winners;e.round++;e.opponent=winners[winners.indexOf(0)^1];}}
 // A reigning champion who wins must remain #1, even when a legacy
 // tournament closes and the background simulation updates every CPU.
 if(oldRank===1&&won){const top=Math.max(...s.players.slice(1).map(p=>p.elo));s.players[0].elo=Math.max(s.players[0].elo,top+.1);}
 const h=s.honors;let newRank=rank();
  // The top three are championship qualification positions, not a play-count reward.
  // Preserve existing top-three saves; a new promotion has to be earned by winning
  // an international tournament or the World Championships.
  const majorWin=won&&e.tier>=2&&s.event===null&&s.history.at(-1)?.won===true;
  if(oldRank>3&&newRank<=3&&!majorWin){
   const third=ranking().filter(q=>q.id!==0)[2];
   s.players[0].elo=Math.min(s.players[0].elo,third.elo-.01);newRank=rank();s.promotionBlocked=true;
  }
 // Only the real title match awards a new world crown.
 if(newRank===1&&oldRank!==1&&!(oldPhase==='title'&&won)){s.players[0].elo=Math.max(...s.players.slice(1).map(p=>p.elo))-.01;newRank=rank();}
 if(newRank===1&&won&&(oldPhase==='title'||oldPhase==='defense'||oldRank===1)){
  if(!h.firstMatches){h.firstMatches=s.players[0].wins+s.players[0].losses;h.firstSeason=s.season;h.firstWeek=s.week;}
  if(oldPhase==='title'){h.reigns++;h.defenseStreak=0;}
  else if(oldPhase==='defense'){h.totalDefenses++;h.defenseStreak++;h.bestDefense=Math.max(h.bestDefense,h.defenseStreak);}
 }
 if(newRank!==1)h.defenseStreak=0;
 s.bestRank=Math.min(s.bestRank,newRank);
 return true;
}
function ensure(){if(!s.event){let e=nextEvent();if(!eligible(e)){const pos=(s.week-1)%52;e=calendar.find(c=>c.week>=pos+1&&eligible(c))||calendar.find(eligible);}choose(e.id);}return s.event;}
function profile(){
 const e=ensure(),p=s.players[e.opponent],orders=ranking(),playerRank=orders.findIndex(q=>q.id===0)+1,opponentRank=orders.findIndex(q=>q.id===p.id)+1;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),playerProgress=(300-playerRank)/299,opponentProgress=(300-opponentRank)/299;
 // Continuous, rank-weighted progression; skill/style add modest differences
 // without making early matches randomly jump to world-champion difficulty.
 const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
  // Early rallies stay approachable; the jump is through the international
  // ranks, and elite tactical pressure is greatest against the top 50.
  const elite=smooth((110-playerRank)/109)*.65+smooth((110-opponentRank)/109)*.35;
  const rankPressure=.075*smooth((190-playerRank)/155)+.045*elite;
  const strength=clamp(.12+.60*playerProgress+.20*opponentProgress+.035*clamp((p.skill-38)/59,0,1)+e.tier*.012+rankPressure,.12,1);
 const level=strength<.39?0:strength<.72?1:2;
 return {id:p.id,name:p.name,opponent:p.name,city:p.country,style:styles[p.style],styleId:p.style,level,goal:e.tier>=2?3:e.tier===1?2:1,rank:opponentRank,playerRank,strength,elite,
  move:1,react:1,moveSpeed:9.4+10.9*strength,depthSpeed:11.9+11.5*strength,reactionDelay:.075-.061*strength,visionLag:.034-.028*strength,
  visionError:.019-.017*strength,visionHz:100+80*strength,
  attack:[.90,.20,.18,.65,.88,.55,.60][p.style],speed:6.1+7.1*strength,weak:p.weak,tech:p.tech};
}
// Warm just the selected opponent's photograph while the match menu is open.
const withPortrait=fn=>(...args)=>{const result=fn(...args);try{const selected=athlete(s.event?.opponent);if(selected)root.TTPortraitCache?.warm(selected.referenceRank);}catch{}return result;};
return {get state(){return s},ranking,rank,points,choose:withPortrait(choose),ensure:withPortrait(ensure),submit:withPortrait(submit),profile:withPortrait(profile),eligible,calendar,checkpoint(d){s.match=d?JSON.parse(JSON.stringify(d)):null;},snapshot:()=>load(s)};
}
// This brain accepts delayed, post-impact observations only. No player input or hidden future path.
function brain(profile){let seen=0,last=null,repeat=0;return {observe(observation){if(!observation||![observation.x,observation.vx,observation.spin].every(Number.isFinite))return;const lane=observation.x<-.23?-1:observation.x>.23?1:0;repeat=last===lane?Math.min(8,repeat+1):0;last=lane;seen++;},aimBias(){return seen>=3?last*.035*repeat:0;},accuracy(x,pressure){return .025+pressure*.22+(Math.abs(x-profile.weak*.45)<.25?.09:0)-Math.min(.04,repeat*.006);},get observations(){return seen;}};}
function solveWorldServe(sx,sy,pace=0,side=1){
 const dir=side===0?-1:1,dt=1/240,decay=Math.exp(-dt*.12),targetX=sy===0?0:Math.sign(sy)*.20;
 let best=null;
 const bias=-sy*dir*.022*1.08;
 for(let speed=2.7;speed<=6.5;speed+=.20)for(let vy=-3.5;vy<=1.5;vy+=.20){
  for(const offset of sy===0?[0]:[-.65,-.24,.17,.58]){
   const vx=bias+offset;
   let X=0,Y=.43,Z=-dir*1.48,U=vx,V=vy,W=dir*speed,A=sx,B=sy,n=0,first=0,netY=0,peak=.43;
   for(let i=0;i<400;i++){
    const oldY=Y,oldZ=Z,ax=B*W*.022,ay=-A*W*.022,az=(A*V-B*U)*.022;
    U+=ax*dt;V+=(ay-9.8)*dt;W+=az*dt;X+=U*dt;Y+=V*dt;Z+=W*dt;A*=decay;B*=decay;peak=Math.max(peak,Y);
    if(oldZ*Z<=0&&oldZ!==Z){netY=oldY+(Y-oldY)*oldZ/(oldZ-Z);if(netY<.225||netY>.80||Math.abs(X)>.78)break;}
    if(oldY>=.035&&Y<.035){
     if(Math.abs(X)>.69||Math.abs(Z)>1.29||Math.sign(Z)!==(n===0?-dir:dir))break;
     n++;if(n===1)first=Z;
     Y=.035;V=-V*.75;W+=Math.sign(W)*Math.max(-.65,Math.min(.65,A*Math.sign(W)*.022));U+=B*Math.sign(W)*.012;
     if(n===2){const apex=.035+V*V/19.6;if(netY>=.225&&apex>=.12&&apex<=.63){
      const cost=Math.abs(Math.abs(Z)-(.85+.12*pace))*2+Math.abs(Math.abs(first)-.65)*.65+Math.abs(apex-.28)*2.0+Math.abs(X-targetX)*1.75+Math.abs(netY-.30)*3.6+Math.max(0,peak-.65)*2+Math.abs(speed-(5.1+1.15*pace))*.60;
      if(!best||cost<best.cost)best={u:[vx,vy,dir*speed],cost,first,landing:Z,x:X,apex,netY,peak};
     }break;}
    }
    if(Y<-.28||Math.abs(Z)>2.3||Math.abs(X)>1.35)break;
   }
  }
 }
 return best;
}

// Spin ramp separate from defensive rank. The initial 276th-ranked player
// sees modest spin; top-ranked opponents can use genuinely heavy mixed spin.
function spinProgress(strength){return Math.pow(Math.max(0,Math.min(1,(strength-.12)/.88)),1.30);}
const spinKinds=['flat','top','back','side','topside','backside'];
function spinKind(style,random=Math.random,serving=false){
 const weights=serving?[.12,.19,.20,.19,.17,.13]:[.12,.26,.18,.15,.17,.12];
 const bias=[1,2,0,3,1,5,4][style];
 if(bias!==undefined)weights[bias]+=.23;
 if(style===1)weights[5]+=.13;
 if(style===3){weights[4]+=.16;weights[5]+=.13;}
 let x=random()*weights.reduce((a,b)=>a+b,0);
 for(let i=0;i<weights.length;i++){x-=weights[i];if(x<0)return spinKinds[i];}
 return 'backside';
}
function spinVector(kind,strength,sign=1,variation=1,serving=false){
 const g=spinProgress(strength),k=serving?1.12:1;
 const values=kind==='flat'?[2+3*g,0]:kind==='top'?[13+137*g,0]:kind==='back'?[-(14+108*g),0]:kind==='side'?[0,17+139*g]:kind==='topside'?[11+107*g,12+101*g]:[-(12+99*g),12+84*g];
 return [values[0]*k*variation,values[1]*k*variation*sign];
}
const worldServeCache=new Map();
function worldServe(profile,random=Math.random){
 const s=profile.strength,style=profile.styleId,sign=random()<.5?-1:1,kind=spinKind(style,random,true);
 const nominal=spinVector(kind,s,sign,1,true);
 // Reduce both components together so the selected rotation does not silently
 // turn into a completely different serve if a heavy mixed serve is unsafe.
 const candidates=[nominal,...[.85,.70,.55,.40,.25].map(f=>nominal.map(x=>x*f)),[0,0]];
 for(const raw of candidates){
  const sx=Math.round(raw[0]),sy=Math.round(raw[1]);
  const pace=Math.round(s*4)/4,key=sx+':'+Math.abs(sy)+':'+pace;let plan=worldServeCache.get(key);
  if(plan===undefined){plan=solveWorldServe(sx,Math.abs(sy),pace);worldServeCache.set(key,plan);if(worldServeCache.size>64)worldServeCache.delete(worldServeCache.keys().next().value);}
  if(plan)return {u:[plan.u[0]*(sy<0?-1:1),plan.u[1],plan.u[2]],sx,sy,kind};
 }
 return null;
}

const api={create,load,fresh,athlete,styles,calendar,milestones,titleFor,nextMilestone,brain,worldServe,spinProgress,spinKind,spinVector};if(typeof module==='object'&&module.exports)module.exports=api;else root.TableCareer=Object.freeze(api);
})(globalThis);

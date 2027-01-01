import { variantText } from './variants.js?v=0.6.5';
import { helpText } from './help.js?v=0.6.5';
import { common, languages } from './common.js?v=0.6.5';
const translations = {
  coinInfo:
    'Za ukończenie partii otrzymasz GC także przy remisie lub przegranej. Wygrana daje premię. Przerwanie partii nie daje GC.|A finished game earns GC even on a draw or loss. Winning adds a bonus. Abandoning a game earns nothing.|Al terminar ganas GC incluso si empatas o pierdes. Vencer da una bonificación. Abandonar no da GC.|Auch bei einem Remis oder einer Niederlage erhältst du GC. Ein Sieg bringt einen Bonus. Ein Abbruch bringt keine GC.|完成对局即可获得 GC，平局或落败也算。获胜有额外奖励。中途放弃没有奖励。|खेल पूरा करने पर हार या ड्रॉ में भी GC मिलते हैं। जीत पर बोनस मिलता है। बीच में छोड़ने पर कुछ नहीं मिलता।|Vous gagnez des GC en terminant une partie, même en cas de défaite ou de nul. La victoire rapporte un bonus. Un abandon ne rapporte rien.|تكسب GC عند إكمال المباراة حتى لو تعادلت أو خسرت. يمنحك الفوز مكافأة إضافية. لا تكسب شيئًا عند الانسحاب.|Ottieni GC anche in caso di pareggio o sconfitta. La vittoria dà un bonus. Se abbandoni non guadagni nulla.|За завершену партію Ви отримуєте GC навіть у разі нічиєї або поразки. Перемога дає бонус. За перервану партію GC не нараховуються.',
  coinBonus:
    'Dodatkowo za wygraną|Extra for a win|Extra por ganar|Zusätzlich für einen Sieg|获胜额外奖励|जीतने पर अतिरिक्त|Bonus de victoire|مكافأة إضافية للفوز|Bonus per la vittoria|Додатково за перемогу',
  title: 'Młynek|Morris|Molino|Mühle|磨棋|मिल|Moulin|الطاحونة|Mulino|Млин',
  classic:
    "Młynek klasyczny|Nine Men's Morris|Molino de nueve|Neunermühle|九子棋|नौ गोटियों का मिल|Moulin à neuf|طاحونة التسع|Mulino a nove|Млин на дев’ять",
  variant: 'Wariant|Variant|Variante|Variante|玩法|प्रकार|Variante|النوع|Variante|Варіант',
  colour:
    'Twoje piony|Your pieces|Tus fichas|Deine Steine|你的棋子|आपकी गोटियाँ|Vos pions|قطعك|Le tue pedine|Ваші фішки',
  white: 'Białe|White|Blancas|Weiß|白方|सफ़ेद|Blancs|الأبيض|Bianche|Білі',
  black: 'Czarne|Black|Negras|Schwarz|黑方|काली|Noirs|الأسود|Nere|Чорні',
  random: 'Losowo|Random|Al azar|Zufällig|随机|यादृच्छिक|Au hasard|عشوائي|A sorte|Випадково',
  place:
    'Postaw pion|Place a piece|Coloca una ficha|Stein setzen|放置棋子|गोटी रखें|Posez un pion|ضع قطعة|Posa una pedina|Поставте фішку',
  slide:
    'Przesuń pion|Slide a piece|Mueve una ficha|Stein ziehen|沿线移子|गोटी चलें|Déplacez un pion|حرّك قطعة|Sposta una pedina|Пересуньте фішку',
  fly: 'Lataj na dowolne pole|Fly to any free point|Vuela a un punto libre|Frei springen|飞到任意空点|किसी खाली बिंदु पर जाएँ|Volez vers un point libre|اقفز إلى أي نقطة خالية|Vola su un punto libero|Переліт на вільну точку',
  capture:
    'Zbij pion|Take a piece|Retira una ficha|Stein entfernen|吃子|गोटी हटाएँ|Retirez un pion|خذ قطعة|Cattura una pedina|Зніміть фішку',
  target:
    'Wybierz wolne pole|Choose a free point|Elige un punto libre|Freien Punkt wählen|选择空点|खाली बिंदु चुनें|Choisissez un point libre|اختر نقطة خالية|Scegli un punto libero|Виберіть вільну точку',
  blocked: 'Blokada|Blocked|Bloqueo|Blockade|无路可走|रास्ता बंद|Blocage|حصار|Blocco|Блокування',
  repeat:
    'Trzecie wystąpienie pozycji|Threefold repetition|Triple repetición|Dreifache Stellungswiederholung|同一局面出现三次|एक ही स्थिति तीन बार|Triple répétition|تكرار الوضع ثلاث مرات|Triplice ripetizione|Триразове повторення позиції',
  quiet:
    '100 ruchów bez bicia|100 moves without a capture|100 movimientos sin capturas|100 Züge ohne Schlagen|连续 100 步未吃子|बिना गोटी हटाए 100 चालें|100 coups sans prise|100 نقلة بلا أخذ|100 mosse senza catture|100 ходів без взяття',
  material:
    'Mniej niż 3 piony|Fewer than 3 pieces|Menos de 3 fichas|Weniger als 3 Steine|不足三子|तीन से कम गोटियाँ|Moins de 3 pions|أقل من ٣ قطع|Meno di 3 pedine|Менше ніж 3 фішки',
  mill: 'Młynek|Mill|Molino|Mühle|三子连线|मिल|Moulin|طاحونة|Mulino|Млин',
  point: 'Pole|Point|Punto|Punkt|点位|बिंदु|Point|نقطة|Punto|Точка',
  legal:
    'Możliwy ruch|Legal move|Movimiento válido|Erlaubter Zug|可以走|वैध चाल|Coup possible|نقلة ممكنة|Mossa valida|Дозволений хід',
  reserve: 'Do ustawienia|In hand|En mano|Vorrat|待放|हाथ में|En réserve|في اليد|In mano|У запасі',
  left: 'Pozostało|Remaining|Restantes|Übrig|剩余|शेष|Restants|المتبقي|Rimaste|Залишилось',
  theme: 'Motyw|Theme|Tema|Design|主题|थीम|Thème|السمة|Tema|Тема',
  toolbar:
    'Sterowanie grą|Game controls|Controles|Spielsteuerung|游戏控制|नियंत्रण|Commandes|التحكم|Comandi|Керування',
  welcome:
    'Wprowadzenie do gry|Introduction|Introducción|Einführung|游戏介绍|परिचय|Introduction|مقدمة|Introduzione|Вступ',
  hints:
    'Pokazuj możliwe ruchy|Show legal moves|Mostrar movimientos|Züge anzeigen|显示可走位置|चालें दिखाएँ|Afficher les coups|إظهار النقلات|Mostra le mosse|Показувати ходи',
  last: 'Ostatni ruch komputera|Last computer move|Última jugada del ordenador|Letzter Computerzug|电脑上一步|कंप्यूटर की पिछली चाल|Dernier coup de l’ordinateur|آخر نقلة للحاسوب|Ultima mossa del computer|Останній хід комп’ютера',
  numbers:
    'Numery pól|Point numbers|Numerar puntos|Punktnummern|点位编号|बिंदु संख्या|Numéros des points|أرقام النقاط|Numeri dei punti|Номери точок',
  motion:
    'Animacje pionów|Animate pieces|Animar fichas|Steine animieren|棋子动画|गोटियों का एनीमेशन|Animer les pions|تحريك القطع|Anima le pedine|Анімація фішок',
  speed:
    'Tempo komputera|Computer speed|Velocidad del ordenador|Computertempo|电脑速度|कंप्यूटर की गति|Vitesse de l’ordinateur|سرعة الحاسوب|Velocità del computer|Темп комп’ютера',
  slow: 'Wolno|Slow|Lenta|Langsam|慢|धीमी|Lente|بطيء|Lenta|Повільно',
  normal: 'Normalnie|Normal|Normal|Normal|正常|सामान्य|Normale|عادي|Normale|Звичайно',
  fast: 'Szybko|Fast|Rápida|Schnell|快|तेज़|Rapide|سريع|Veloce|Швидко',
  cancel: 'Anuluj|Cancel|Cancelar|Abbrechen|取消|रद्द करें|Annuler|إلغاء|Annulla|Скасувати',
  save: 'Zapisz|Save|Guardar|Speichern|保存|सहेजें|Enregistrer|حفظ|Salva|Зберегти',
  importBackup:
    'Wczytaj kopię|Import backup|Importar copia|Sicherung laden|导入备份|बैकअप लोड करें|Importer la sauvegarde|استيراد نسخة|Importa copia|Імпортувати копію',
  imported:
    'Wczytano kopię.|Backup imported.|Copia importada.|Sicherung geladen.|已导入。|बैकअप लोड हुआ।|Sauvegarde importée.|تم الاستيراد.|Copia importata.|Копію завантажено.',
  importError:
    'Nie udało się wczytać kopii.|Could not import backup.|Error al importar.|Import fehlgeschlagen.|导入失败。|बैकअप लोड नहीं हुआ।|Échec de l’importation.|تعذر الاستيراد.|Importazione non riuscita.|Не вдалося завантажити копію.',
  backup:
    'Wczytanie zastąpi ustawienia i połączy wyniki. Bieżąca partia i historia pozostaną bez zmian.|Import replaces settings and merges results. The current game and history stay on this device.|Se sustituyen los ajustes y se combinan los resultados. Se conservan partida e historial.|Einstellungen werden ersetzt und Ergebnisse zusammengeführt. Partie und Verlauf bleiben erhalten.|导入会替换设置、合并成绩，保留当前对局和记录。|सेटिंग्स बदलेंगी और परिणाम जुड़ेंगे। मौजूदा खेल और इतिहास सुरक्षित रहेंगे।|Les réglages seront remplacés et les résultats fusionnés. La partie et son historique seront conservés.|يستبدل الاستيراد الإعدادات ويدمج النتائج ويحفظ المباراة وسجلها.|Le impostazioni saranno sostituite e i risultati uniti. Partita e cronologia restano invariate.|Налаштування буде замінено, результати об’єднано. Поточна партія й історія збережуться.',
  rules:
    'Ustawiajcie na zmianę po jednym pionie na wolnym polu. Trzy własne piony na jednej prostej połączonej linią tworzą młynek.|Take turns placing one piece on a free point. Three of your pieces in a straight connected line form a mill.|Por turnos, coloca una ficha en un punto libre. Tres fichas propias en línea recta conectada forman un molino.|Setzt abwechselnd einen Stein auf einen freien Punkt. Drei eigene Steine auf einer geraden Verbindung bilden eine Mühle.|双方轮流在空点放一子。己方三子沿直线相连就形成一磨。|बारी-बारी से एक खाली बिंदु पर गोटी रखें। सीधी रेखा पर जुड़ी अपनी तीन गोटियाँ मिल बनाती हैं।|Posez chacun votre tour un pion sur un point libre. Trois de vos pions reliés en ligne droite forment un moulin.|ضعوا بالتناوب قطعة على نقطة خالية. ثلاث قطع لك على خط مستقيم متصل تكوّن طاحونة.|A turno posate una pedina su un punto libero. Tre pedine dello stesso colore collegate in linea retta formano un mulino.|По черзі ставте по одній фішці на вільну точку. Три Ваші фішки на одній прямій, з’єднані лінією, утворюють млин.',
};
export const copy = Object.fromEntries(
  languages.map((lang, i) => [
    lang,
    Object.fromEntries(
      Object.entries({ ...common, ...translations, ...helpText, ...variantText }).map(([k, row]) => {
        const a = typeof row === 'string' ? row.split('|') : row;
        if (a.length !== 10) throw Error(k);
        return [k, a[i]];
      }),
    ),
  ]),
);

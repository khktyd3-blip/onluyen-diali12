/* V17.1 — kiểm tra bảo thủ bằng quy tắc, không gọi API hoặc suy đoán đáp án. */
(function(g){
"use strict";
const t=x=>String(x??"").trim(),fold=x=>t(x).normalize("NFC").toLocaleLowerCase("vi").replace(/\s+/g," ");
const plain=x=>fold(x).normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/g,"d");
const comparable=x=>plain(x).replace(/[^a-z0-9]+/g," ").trim();
const words=x=>fold(x).match(/[\p{L}\p{N}]+/gu)||[];
const LEVEL={block:"Cần sửa trước khi duyệt",review:"Cần giáo viên đối chiếu",note:"Thông tin cần bổ sung"};
const CATEGORIES={structure:"Cấu trúc / đáp án",language:"Lời dẫn / chính tả",options:"Phương án / nhận định",context:"Ngữ liệu",explanation:"Đáp án / hướng dẫn giải",curriculum:"Phạm vi / mức độ",duplicate:"Trùng lặp"};
const sourceDependent=/\b(?:theo|căn cứ(?: vào)?|dựa vào)\s+(?:(?:nội dung|thông tin|kiến thức)\s+(?:trong|của)\s+)?(?:sgk|sách giáo khoa|bài học|bài này|tài liệu(?: này)?)\b|(?:trong|ở)\s+(?:sgk|sách giáo khoa|bài học|bài này|tài liệu này)\b|(?:được|đã)\s+(?:nêu|nhắc đến|đề cập|trình bày|giới thiệu|liệt kê)\s+(?:trong|ở)\s+(?:bài(?: học| này)?|sgk|sách giáo khoa|tài liệu)|(?:sgk|sách giáo khoa)\s+(?:ghi|nêu|trình bày|đề cập|cho biết)|(?:trong|ở)\s+bài(?=\s+(?:là|được|gồm|có)|[.,;:?!]|$)/iu;
const placeholders=/^(?:phương án\s*[1-4]|đáp án\s*[1-4]|câu hỏi mẫu|thay nội dung|điền nội dung)[.!]?$/iu;
function contextOf(q,resolve){let list=Array.isArray(q.context)?q.context.slice():[];if(q.contextBaseId&&resolve){const orig=resolve(q.contextBaseId);if(orig?.context)for(const b of orig.context)if(b.type!=="text"&&!list.some(x=>x.type===b.type&&(x===b||b.src&&x.src===b.src||b.rows&&JSON.stringify(x.rows)===JSON.stringify(b.rows)||b.series&&JSON.stringify(x.series)===JSON.stringify(b.series))))list.push(b)}return list}
function scan(q,env={}){
 const issues=[];const add=(code,level,cat,message,suggestion,field="")=>issues.push({code,level,cat,message,suggestion,field});q=q||{};
 const stem=t(q.stem),opts=q.type==="mc"?q.options:q.type==="tf"?q.statements:null;
 if(!["mc","tf","short"].includes(q.type))add("TYPE","block","structure","Dạng câu hỏi không hợp lệ.","Chọn một trong ba dạng được hỗ trợ.");
 if(!stem)add("STEM","block","structure","Thiếu lời dẫn.","Bổ sung câu hỏi độc lập, rõ nội dung cần đánh giá.");
 if(placeholders.test(stem)||/\blorem ipsum\b|\bTODO\b|\bTBD\b/.test(stem))add("PLACEHOLDER","block","language","Lời dẫn còn văn bản mẫu.","Thay bằng câu hỏi thực tế.");
 if(/\uFFFD|\u0000/.test(stem))add("OCR_CHAR","review","language","Có kí tự lỗi mã hoá/OCR.","Đối chiếu bản gốc, sửa chữ hoặc dấu bị lỗi.");
 if(sourceDependent.test(stem))add("SGK_STEM","review","language","Lời dẫn phụ thuộc vào SGK hoặc bài học.","Viết lại thành câu hỏi kiến thức địa lí độc lập; ghi tên tài liệu ở Nguồn, hoặc cung cấp ngữ liệu cụ thể.","Lời dẫn");
 // Generic stem "Cho thông tin sau" is valid with a supplied stimulus.
 if(stem&&/^\s*\p{Ll}/u.test(stem)&&!/^a\)|^b\)|^c\)|^d\)/u.test(stem))add("STEM_CASE","review","language","Lời dẫn có dấu hiệu chưa viết hoa đầu câu.","Rà soát chính tả và chữ đầu câu.","Lời dẫn");
 if(/\bkhông\s+phải\s+không|\bkhông\s+đúng\s+ngoại\s+trừ|\bkhông\b.{0,25}\bngoại trừ\b/iu.test(stem))add("DOUBLE_NEG","review","language","Có dấu hiệu phủ định kép.","Ưu tiên câu hỏi khẳng định, hoặc làm rõ yêu cầu phủ định.");
 if(opts!==null){
  if(!Array.isArray(opts)||opts.length!==4||opts.some(x=>!t(x)))add("CHOICES","block","structure","Không đủ 4 phương án/nhận định có nội dung.","Điền đủ A–D hoặc a–d.");
  else {
   const norms=opts.map(x=>fold(x).replace(/[.?!;:]+$/g,""));
   if(new Set(norms).size!==4)add("SAME_OPTION","block","options","Phương án/nhận định trùng nhau.","Bảo đảm 4 phương án khác nhau.");
   opts.forEach((x,i)=>{const field=(q.type==="tf"?"abcd":"ABCD")[i];if(sourceDependent.test(x))add("SGK_OPTION","review","language","Phương án/nhận định "+field+" phụ thuộc vào tài liệu.","Viết lại nhận định độc lập, đánh giá kiến thức thay vì khả năng nhớ sách.",field);if(placeholders.test(x))add("OPTION_TEMPLATE","block","options","Phương án "+field+" còn nội dung mẫu.","Thay phương án nhiễu bằng nội dung hợp lí.",field)});
   if(q.type==="mc"){
    if(opts.some(x=>/^(?:tất cả(?: các)?(?: phương án| ý)?(?: trên| đều đúng| đều sai)|cả\s+[abc]\s*(?:và|,|&)|không (?:có )?phương án nào)/iu.test(t(x))))add("ALL_NONE","review","options","Có phương án kiểu tất cả/không có phương án hoặc tổ hợp chữ cái.","Ưu tiên bốn phương án độc lập, cùng loại nội dung.");
    const lens=opts.map(x=>words(x).length),min=Math.min(...lens),max=Math.max(...lens);
    if(min>0&&max>=8&&max-min>=6&&max/min>=2.5)add("OPTION_LENGTH","review","options","Độ dài phương án chênh lệch rõ ("+min+"–"+max+" từ).","Cân đối độ dài và cấu trúc; không kéo dài bằng từ thừa.");
    if(Number.isInteger(q.key)&&q.key>=0&&q.key<4&&lens[q.key]>=8&&lens[q.key]>=Math.max(...lens.filter((_,i)=>i!==q.key))*1.7&&lens[q.key]-Math.max(...lens.filter((_,i)=>i!==q.key))>=5)add("KEY_LENGTH","review","options","Phương án đúng dài nổi bật so với các phương án nhiễu.","Kiểm tra khả năng đoán đáp án dựa vào hình thức.");
    if(opts.some(x=>/^(?:[A-D][.)]\s+)/.test(t(x))))add("OPTION_LABEL","review","options","Nhãn A–D có thể đã được nhập lặp trong nội dung.","Xoá nhãn thừa; website tự hiển thị chữ cái.");
   }else if(Array.isArray(q.key)&&q.key.length===4&&q.key.every(v=>v===q.key[0]))add("TF_PATTERN","review","options","Cả 4 nhận định cùng đúng hoặc cùng sai.","Đối chiếu ý đồ đánh giá; không tự đảo nhận định hoặc đáp án.");
  }
 }
 const validKey=q.type==="mc"?Number.isInteger(q.key)&&q.key>=0&&q.key<=3:q.type==="tf"?Array.isArray(q.key)&&q.key.length===4&&q.key.every(x=>typeof x==="boolean"):q.type==="short"?typeof q.key==="number"&&Number.isFinite(q.key):false;
 if(!validKey)add("KEY","block","structure","Đáp án sai định dạng hoặc thiếu.","Đối chiếu nguồn và nhập đáp án hợp lệ; hệ thống không suy đoán.");
 const lesson=env.lesson?.(q.lesson),gr=Number(q.grade);
 if(Number(q.lesson)>0&&env.lesson&&!lesson)add("UNKNOWN_LESSON","block","curriculum","Không nhận diện được bài/chuyên đề.","Chọn bài đã có trong chương trình; với câu cũ, tạo câu mới đúng bài và ẩn câu cũ nếu cần.");
 if(lesson?.practice==="report")add("REPORT_LESSON","block","curriculum","Bài thực hành viết báo cáo không dùng cho trắc nghiệm này.","Chuyển câu sang bài lí thuyết phù hợp hoặc giữ ở học liệu.");
 if(lesson&&[10,11,12].includes(gr)&&gr!==Number(lesson.grade))add("GRADE","block","curriculum","Khối khai báo không khớp bài học.","Kiểm tra lại khối và số bài, không chuyển kết quả học sinh.");
 if(!q.difficulty||q.difficulty==="Chưa phân loại")add("DIFFICULTY","note","curriculum","Chưa xác định mức độ tư duy.","Giáo viên đối chiếu yêu cầu cần đạt và chọn Nhận biết, Thông hiểu hoặc Vận dụng.");
 const ctx=contextOf(q,env.resolve),validCtx=ctx.filter(b=>b?.type==="text"&&t(b.text)||b?.type==="table"&&Array.isArray(b.rows)&&b.rows.length>=2||b?.type==="chart"||b?.type==="image"&&t(b.src));
 if(q.contextBaseId&&env.resolve&&!env.resolve(q.contextBaseId))add("BAD_BASE","block","context","Không tìm thấy ngữ liệu gốc được tham chiếu.","Khôi phục hoặc nhập đầy đủ bảng, bản đồ, biểu đồ trước khi duyệt.");
 const need=/(?:cho|dựa vào|căn cứ(?: vào)?|quan sát|đọc|từ)\s+(?:(?:ngữ liệu |hình |sơ đồ )?)?(?:bảng(?: số liệu)?|biểu đồ|bản đồ|sơ đồ|hình(?: ảnh)?|thông tin|đoạn thông tin)(?:\s+(?:sau(?: đây)?|trên|dưới đây|[0-9]+(?:\.[0-9]+)*))?\s*[:.]?/iu.test(stem);
 // Unambiguous referential lead only. A self-contained statement with numbers can legitimately refer to a named source.
 const explicit=/(?:cho|dựa vào|căn cứ(?: vào)?|quan sát)\s+(?:bảng(?: số liệu)?|biểu đồ|bản đồ|sơ đồ|hình(?: ảnh)?|thông tin|đoạn thông tin)\s+(?:sau(?: đây)?|trên|dưới đây)\s*[:.]?|^\s*cho\s+(?:bảng(?: số liệu)?|biểu đồ|bản đồ|thông tin)\s*:\s*$/iu.test(stem);
 if(explicit&&!validCtx.length&&!q.contextBaseId&&!/[:]\s*[^:]{45,}/u.test(stem))add("MISSING_CONTEXT","block","context","Lời dẫn yêu cầu ngữ liệu nhưng không có nội dung kèm theo.","Bổ sung bảng, biểu đồ, bản đồ hoặc đoạn thông tin gốc.");
 else if(need&&!validCtx.length&&!q.contextBaseId&&!/\d/.test(stem))add("CHECK_CONTEXT","review","context","Có lời dẫn tham chiếu ngữ liệu; chưa thấy ngữ liệu kèm.","Kiểm tra xem câu hỏi đã độc lập và đủ dữ kiện chưa.");
 if(q.type==="tf"&&!validCtx.length&&!q.contextBaseId&&stem.length<90)add("TF_STIMULUS","review","context","Câu đúng – sai chưa thấy ngữ liệu rõ ràng.","Bổ sung ngữ liệu chung phù hợp hoặc xác nhận câu đã đủ thông tin.");
 let hasData=false;for(const b of ctx){if(!b||typeof b!=="object"){add("BAD_CONTEXT","block","context","Ngữ liệu có cấu trúc lỗi.","Bổ sung ngữ liệu đúng định dạng.");continue}if(b.type==="table"){hasData=true;const rows=b.rows;if(!Array.isArray(rows)||rows.length<2||!Array.isArray(rows[0])||rows[0].length<2||rows.some(r=>!Array.isArray(r)||r.length!==rows[0].length))add("TABLE_SHAPE","block","context","Bảng số liệu thiếu dòng/cột hoặc không đồng nhất.","Đối chiếu bản gốc; giữ tên bảng, đơn vị và năm.");}
  if(b.type==="chart")hasData=true;
  if(b.type==="image"&&(!t(b.src)||!(/^(?:https:\/\/|data:image\/(?:png|jpeg|webp);base64,)/i.test(t(b.src)))))add("IMAGE","block","context","Ảnh ngữ liệu thiếu hoặc đường dẫn không hợp lệ.","Bổ sung ảnh gốc/URL HTTPS.");
 }
 if(hasData&&!t(q.source)&&!validCtx.some(b=>b.type==="text"&&/(?:nguồn|theo |niên giám)/iu.test(b.text)))add("DATA_SOURCE","review","context","Ngữ liệu số liệu chưa thấy thông tin nguồn.","Bổ sung tên nguồn, năm; kiểm tra đơn vị và số liệu.");
 const ex=g.BankV10?.explanationStatus({...q,explanations:Array.isArray(q.explanations)?q.explanations:[]})??(t(q.guide)?"complete":"missing");
 if(ex!=="complete")add("EXPLANATION","review","explanation",ex==="missing"?"Chưa có hướng dẫn giải.":"Giải thích chưa đầy đủ.","Giải thích đáp án đúng; với đúng – sai, giải thích cả bốn nhận định.");
 if(sourceDependent.test(t(q.guide))||(Array.isArray(q.explanations)?q.explanations:[]).some(x=>sourceDependent.test(t(x))))add("SGK_GUIDE","review","explanation","Lời giải có cách diễn đạt phụ thuộc tài liệu.","Giải thích bằng kiến thức, số liệu hoặc lập luận; ghi nguồn tách riêng, không chỉ nêu 'theo SGK'.");
 const ans=(t(q.guide).match(/(?:^|\n|[.!?]\s+)\s*(?:đáp án(?: đúng)?|chọn đáp án)\s*[:：]\s*([A-D])\b/iu)||[])[1];if(q.type==="mc"&&validKey&&ans&&ans.toUpperCase()!=="ABCD"[q.key])add("KEY_GUIDE","block","explanation","Chữ cái đáp án trong lời giải không khớp đáp án khai báo.","Kiểm tra phương án và sửa lời giải/đáp án trước khi công bố.");
 if(q.type==="tf"&&validKey)for(let i=0;i<4;i++){const prefix=t(q.explanations?.[i]).match(/^\s*(?:[a-d][.)]\s*)?(đúng|sai)\s*[.:;–—-]/iu);if(prefix&&(fold(prefix[1])==="đúng")!==q.key[i])add("TF_GUIDE","block","explanation","Giải thích ý "+"abcd"[i]+" bắt đầu bằng Đúng/Sai trái với đáp án.","Đối chiếu nhận định và giải thích; không đổi tự động.","abcd"[i])}
 if(q.type==="short"&&validKey){
  const dec=!Number.isInteger(q.key),hasRound=/(?:làm tròn|chữ số thập phân|hàng (?:đơn vị|chục|trăm|nghìn|phần mười|phần trăm))/iu.test(stem);
  if(dec&&!hasRound)add("ROUND","review","structure","Đáp án thập phân nhưng chưa thấy yêu cầu làm tròn.","Nếu kết quả cần làm tròn, nêu rõ hàng/chữ số thập phân; nếu số chính xác thì xác nhận.");
  if(!t(q.unit)&&!t(q.answer)&&!/\b(?:bao nhiêu|tỉ lệ|tỉ trọng|phần trăm|mật độ|năng suất|tốc độ|km|ha|tấn|người|đơn vị|%)/iu.test(stem))add("SHORT_UNIT","review","structure","Chưa thấy đơn vị hoặc yêu cầu số cần trả lời.","Ghi đơn vị trong lời dẫn nếu đại lượng có đơn vị.");
  if(t(q.guide)&&!/\d/u.test(q.guide))add("SHORT_STEPS","review","explanation","Lời giải tính toán không thấy phép thay số/kết quả.","Bổ sung công thức, thay số, kết quả và làm tròn nếu cần.");
 }
 return issues
}
function matchIssue(hit,q,otherGrade){
 if(!hit||hit.kind==="new"||!hit.match)return null;
 const match=hit.match,scope=otherGrade?" (khác khối)":"";
 const kind=hit.kind,level=kind==="conflict"||kind==="duplicate"&&!otherGrade?"block":"review";
 return {code:"DUP_"+kind.toUpperCase(),level,cat:"duplicate",message:(kind==="conflict"?"Trùng nội dung nhưng mâu thuẫn đáp án":kind==="duplicate"?"Trùng khớp nội dung":kind==="variant"?"Cùng dạng, chỉ thay đổi số liệu":"Câu hỏi gần giống theo bộ lọc từ khoá")+scope+".",suggestion:kind==="conflict"?"Đối chiếu nguồn và giải quyết mâu thuẫn; không tự đổi đáp án.":kind==="variant"?"Ưu tiên câu đánh giá kĩ năng/kiến thức khác; giữ biến thể chỉ khi có mục tiêu riêng.":"Mở câu đối chiếu, xác định có cùng kiến thức/kĩ năng cần đánh giá hay không.",matchId:match.id,matchRoot:match.root||match.id,matchStem:t(match.q?.stem),matchKey:safeKey(match.q),score:hit.score,matchStatus:match.status}
}
function safeKey(q){try{return g.ImportV16?.keyView(q)||String(q?.key??"")}catch{return "Chưa hợp lệ"}}
function severity(issues){return issues.some(i=>i.level==="block")?"block":issues.some(i=>i.level==="review")?"review":"clear"}
function hash(q){ // content stamp, not for security; invalidated by changes to any field
 let s=JSON.stringify([q.lesson,q.grade,q.type,q.stem,q.options,q.statements,q.key,q.guide,q.explanations,q.context,q.contextBaseId,q.unit,q.source,q.difficulty]),h1=2166136261,h2=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,16777619);h2=Math.imul(h2,33)^c}return (h1>>>0).toString(36)+"-"+(h2>>>0).toString(36)
}
g.QualityV171={scan,matchIssue,severity,contextOf,hash,safeKey,LEVEL,CATEGORIES}
})(window);

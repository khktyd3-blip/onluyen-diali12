/* Danh mục SGK và sách Chuyên đề học tập lớp 12, theo mục lục GV cung cấp.
   Chỉ bổ sung khung, không sinh câu hỏi và không sửa học liệu. */
(function(g){
'use strict';
const C=g.CurriculumV13;
const P=[
{id:'nature',title:'Địa lí tự nhiên',group:'Tự nhiên',ids:[1,2,3,4,5,6]},
{id:'population',title:'Địa lí dân cư',group:'Dân cư',ids:[7,8,9,10]},
{id:'economy',title:'Địa lí các ngành kinh tế',group:'Các ngành kinh tế',ids:[11,12,13,14,15,16,17,18,19,20,21,22,23]},
{id:'regions',title:'Địa lí các vùng kinh tế – xã hội',group:'Các vùng kinh tế – xã hội',ids:[24,25,26,27,28,29,30,31,32,33,34]},
{id:'local',title:'Địa lí địa phương',group:'Địa lí địa phương',ids:[35]}
];
const titles=[
'Vị trí địa lí và phạm vi lãnh thổ',
'Thiên nhiên nhiệt đới ẩm gió mùa',
'Sự phân hoá đa dạng của thiên nhiên',
'Thực hành: Viết báo cáo về sự phân hoá tự nhiên Việt Nam',
'Vấn đề sử dụng hợp lí tài nguyên thiên nhiên và bảo vệ môi trường',
'Thực hành: Tuyên truyền sử dụng hợp lí tài nguyên thiên nhiên hoặc bảo vệ môi trường ở địa phương',
'Dân số Việt Nam',
'Lao động và việc làm',
'Đô thị hoá',
'Thực hành: Viết báo cáo về một chủ đề dân cư ở Việt Nam',
'Chuyển dịch cơ cấu kinh tế',
'Vấn đề phát triển ngành nông nghiệp',
'Vấn đề phát triển ngành lâm nghiệp và thuỷ sản',
'Tổ chức lãnh thổ nông nghiệp',
'Thực hành: Tìm hiểu vai trò, tình hình phát triển và chuyển dịch cơ cấu ngành nông nghiệp, lâm nghiệp và thuỷ sản',
'Chuyển dịch cơ cấu ngành công nghiệp',
'Một số ngành công nghiệp',
'Một số hình thức tổ chức lãnh thổ công nghiệp',
'Thực hành: Vẽ biểu đồ, nhận xét và giải thích tình hình phát triển ngành công nghiệp',
'Vai trò, các nhân tố ảnh hưởng đến sự phát triển và phân bố các ngành dịch vụ',
'Giao thông vận tải và bưu chính viễn thông',
'Thương mại và du lịch',
'Thực hành: Tìm hiểu sự phát triển một số ngành dịch vụ',
'Khai thác thế mạnh ở Trung du và miền núi phía Bắc',
'Phát triển kinh tế – xã hội ở Đồng bằng sông Hồng',
'Thực hành: Tìm hiểu vấn đề phát triển kinh tế biển ở Đồng bằng sông Hồng',
'Phát triển kinh tế – xã hội ở Bắc Trung Bộ',
'Phát triển kinh tế – xã hội ở Duyên hải Nam Trung Bộ và Tây Nguyên (Nam Trung Bộ)',
'Thực hành: Phân tích ý nghĩa của phát triển kinh tế – xã hội đối với quốc phòng, an ninh ở Duyên hải Nam Trung Bộ và Tây Nguyên (Nam Trung Bộ)',
'Phát triển kinh tế – xã hội ở Đông Nam Bộ',
'Sử dụng hợp lí tự nhiên để phát triển kinh tế ở Đồng bằng sông Cửu Long',
'Thực hành: Viết báo cáo về biến đổi khí hậu ở Đồng bằng sông Cửu Long',
'Phát triển kinh tế và đảm bảo quốc phòng, an ninh ở Biển Đông và các đảo, quần đảo',
'Thực hành: Viết báo cáo tuyên truyền về bảo vệ chủ quyền biển, đảo của Việt Nam',
'Thực hành: Tìm hiểu Địa lí địa phương'
];
const practice={4:'report',6:'report',10:'report',15:'skill',19:'skill',23:'skill',26:'skill',29:'skill',32:'report',34:'report',35:'skill'};
const special=[
{number:'12.1',title:'Thiên tai và biện pháp phòng chống',outline:['Những vấn đề chung về thiên tai','Một số thiên tai thường xảy ra ở Việt Nam','Thực hành: Tìm hiểu thiên tai ở Việt Nam']},
{number:'12.2',title:'Phát triển vùng',outline:['Quan niệm, ý nghĩa, cơ sở hình thành vùng','Phân biệt các loại vùng kinh tế','Các loại vùng kinh tế ở Việt Nam','Thực hành: Tìm hiểu và viết báo cáo về vùng kinh tế – xã hội ở nước ta']},
{number:'12.3',title:'Phát triển làng nghề',outline:['Những vấn đề chung','Phát triển làng nghề và các tác động','Thực hành: Tìm hiểu làng nghề ở địa phương']}
].map((x,i)=>({...x,id:1201001+i,grade:12,kind:'special',group:'Chuyên đề học tập',part:'special',term:1,curriculum12:true,practice:'',framework:true,objectives:[],scope:'Danh mục nội dung theo sách Chuyên đề học tập Địa lí 12.'}));
const all=P.flatMap((p,i)=>p.ids.map(n=>({...C.byId[n],id:n,grade:12,kind:'lesson',number:n,title:titles[n-1],part:p.id,group:p.group,partNumber:i+1,curriculum12:true,practice:practice[n]||'',term:C.byId[n]?.term??1})));
C.parts.splice(0,C.parts.length,...P);
C.lessons.splice(0,C.lessons.length,...all,...special);
for(const l of C.lessons)C.byId[l.id]=l;
g.Grade12V187={parts:P,lessons:all,special,practice};
})(window);

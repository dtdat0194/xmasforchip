/* =====================================================================
   NỘI DUNG THIỆP: chỉ cần sửa file này.
   - Chữ nằm giữa hai dấu nháy  "..."
   - Giữ nguyên dấu phẩy ở cuối mỗi dòng.
   ===================================================================== */
window.CARD_CONFIG = {
  // Tên hiện trên tab trình duyệt
  title: "Happy New Year 2027",

  // ---------- 1. MÀN MỞ ĐẦU (con ếch) ----------
  opening: {
    // Mỗi dòng hiện lần lượt; dòng cuối in đậm và có trái tim
    lines: [
      "Congrats!",
      "Our relationship was",
      "auto-renewed for 2027.",
      "No refunds, no cancellations.",
      "Only hugs and kisses.",
      "You’re stuck with me.",
    ],
  },

  // ---------- 2. POSTCARD + BÓ HOA ----------
  postcard: {
    heading: "Happy New Year,\nMy Love!",       // \n là xuống dòng
    text: "Mùa đông thì hoa mau tàn, nên mình trồng cho cậu một bó bằng chữ. Nó nở chậm thôi, nhưng sẽ không bao giờ héo.",
    to: "Chip",                                 // dòng "To"
    from: "Dat",                                  // dòng "From"
    place: "31.12.2026",                          // dòng "Date"
  },

  // ---------- 3. BA TẤM HÌNH ----------
  // Từ nhỏ đến lớn. Muốn đổi hình: thay file trong thư mục photos/ (tỉ lệ 8:9 là đẹp nhất).
  photos: {
    heading: "Highlights",
    items: ["photos/1.jpg", "photos/2.jpg", "photos/3.jpg"],
  },

  // ---------- 4. LÁ THƯ VIẾT TAY ----------
  letter: {
    heading: "A letter for you",
    subtitle: "read it slowly",
    date: "Đêm cuối năm 2026",
    greeting: "Gửi cậu, người mình thương,",
    // NỘI DUNG TẠM: thay bằng lá thư thật. Dài bao nhiêu cũng được, thư sẽ tự cuộn.
    body: [
      "Năm cũ sắp khép lại, và khi nhìn lại, mình thấy ở đâu cũng có cậu. Trong những buổi tối gọi nhau tới khuya, trong những quãng đường về nhà đi thật chậm, trong cả những ngày chẳng có gì đặc biệt.",
      "Cảm ơn cậu đã kiên nhẫn với mình, đã cười với những câu đùa nhạt nhẽo, và đã ở lại cả vào những hôm mình không dễ thương chút nào.",
      "Sang năm 2027, mình không ước điều gì lớn lao. Mình chỉ mong hai đứa có thêm thật nhiều buổi sáng bình yên, thêm vài chuyến đi xa, và vẫn nắm tay nhau như bây giờ.",
    ],
    closing: "Thương cậu thật nhiều,",
    signature: "Mình",
  },

  // ---------- 5. ĐẾM NGƯỢC 10 → 0 ----------
  countdown: {
    beat: 1.15,                                   // mỗi số kéo dài bao nhiêu giây
    // Có video riêng? Điền đường dẫn, ví dụ "video/countdown.mp4".
    video: "",
    finalHeading: "Happy New Year",
    finalText: "Chúc mừng năm mới, người mình thương.",
  },
};

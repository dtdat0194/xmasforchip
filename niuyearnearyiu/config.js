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
    // Tờ giấy đầu tiên; bấm ngôi sao thì con ếch mới hiện
    before: {
      heading: "Before you open this…",
      text: [
        "Trước khi mở món quà này, anh chỉ muốn em biết rằng em quan trọng với anh đến nhường nào. Anh đã tự tay làm nó, từng chút một, mong là em sẽ mỉm cười khi mình cùng bước sang năm mới.",
        "Cảm ơn em vì đã là người anh thương nhất.",
      ],
    },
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
    text: "Mùa đông thì hoa mau tàn, nên anh trồng cho em một bó bằng chữ. Nó nở chậm thôi, nhưng sẽ không bao giờ héo.",
    to: "Chip",                                 // dòng "To"
    from: "Ti",                                  // dòng "From"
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
    heading: "For Chip,",
    photo: "photos/letter.jpg",
    greeting: "Chíp,",
    body: [
      "Năm mới đến rồi,",
      "Chúc em vẫn luôn được là chính mình, và mọi thứ sẽ nhẹ nhàng hơn với em một chút. Mong là những ngày em cố gắng sẽ có kết quả và những mục tiêu em theo đuổi sẽ thành hiện thực. Mọi chuyện không phải lúc nào cũng dễ dàng nhưng anh tin em sẽ làm tốt theo cách của riêng mình, và anh vẫn luôn ở đây, thương em, tin tưởng và đồng hành cùng em.",
      "Cuối cùng, mong năm mới của Chíp sẽ thật nhiều niềm vui, bình an và may mắn.",
      "Hy vọng anh vẫn là người được viết thư cho Chíp vào ngày này năm sau.",
    ],
    signature: "Đạt.",
  },

  // ---------- 5. ĐẾM NGƯỢC 10 → 0 ----------
  countdown: {
    beat: 1.15,                                   // mỗi số kéo dài bao nhiêu giây
    // Có video riêng? Điền đường dẫn, ví dụ "video/countdown.mp4".
    video: "",
    finalHeading: "Happy New Year",
    finalText: "Chúc mừng năm mới, Chíp.",
  },
};

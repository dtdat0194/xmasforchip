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
    before: { heading: "Before you open this…" },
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
    text: "Maybe I don’t say this enough, but I deeply appreciate every single thing you do for me and you matter more than you think you do.",
    to: "Chip",                                 // dòng "To"
    from: "Ti",                                  // dòng "From"
    place: "31.12.2026",                          // dòng "Date"
  },

  // ---------- 3. BA TẤM HÌNH ----------
  // Từ nhỏ đến lớn. Muốn đổi hình: thay file trong thư mục photos/ (tỉ lệ 8:9 là đẹp nhất).
  photos: {
    heading: "Highlights",
    items: [
      { src: "photos/1.jpg", caption: "Saw her." },
      { src: "photos/2.jpg", caption: "Wanted her. Got her." },
      { src: "photos/3.jpg", caption: "Now she bullies me." },
    ],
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
    fireworksVolume: 0.8,                         // tiếng pháo hoa ở trang cuối, 0 = tắt
    beat: 1.15,                                   // mỗi số kéo dài bao nhiêu giây
    // Video chiếu sau số 0, trước Happy New Year. Để trống "" thì bỏ qua đoạn này.
    video: "video/newyear.mp4",
    videoSize: 0.6,                               // cỡ video so với màn hình (0.6 = 60%)
    finalHeading: "Happy New Year",
    // Nút ở trang cuối: chữ hiện từng chữ, rồi chiếu video thứ hai, xong quay về Happy New Year
    extra: {
      button: "Open this",
      text: "Thành quả tập luyện năm qua...",
      video: "video/gym.mp4",
    },
  },
};

// Lời thoại minh họa trong cảnh mô phỏng. Các cuộc gặp này độc lập với bảy chặng.
export const PORT_CONVERSATIONS = {
  portBanHang: {
    speaker: 'Chị bán nước',
    place: 'Ki-ốt bên quảng trường',
    greeting: 'Đi bộ từ bến lên chắc khát rồi nhỉ? Chị vừa mở một trái dừa, em uống cho mát nhé!',
    choices: [
      { question: 'Cho em một trái dừa nhé!', gesture: true,
        reply: 'Của em đây. Chị cắm sẵn ống hút rồi đấy. Cứ đứng dưới mái hiên nghỉ chân một lát.' },
      { question: 'Từ đây ra nhà ga lối nào ạ?',
        reply: 'Em trở ra quảng trường, tìm tòa nhà mặt kính cạnh biển chào đỏ nhé. Đấy là nhà ga hành khách.' },
    ],
  },
  portKhachDuLich: {
    speaker: 'Du khách',
    place: 'Cầu dẫn bến ca nô',
    greeting: 'Mình vừa xuống ca nô. Nhìn qua ống kính mới thấy cả cầu dẫn như một đường thẳng nối biển với đảo!',
    choices: [
      { question: 'Bạn chụp giúp mình nhé?', gesture: true,
        reply: 'Được chứ! Nhìn vào ống kính này. Một, hai, ba… Cười lên nào!' },
      { question: 'Bạn thích góc nào nhất?',
        reply: 'Mình thích góc nhìn từ quảng trường ra biển. Từ đó thấy cả cầu dẫn, bến phao và ca nô trong cùng một khung hình.' },
    ],
  },
  portNguDan: {
    speaker: 'Ngư dân mang phao',
    place: 'Cầu cá Vạn Gia',
    greeting: 'Chào cháu! Chú đang mang chiếc phao tròn này ra thuyền. Trên cầu cá lúc nào cũng có người qua lại.',
    choices: [
      { question: 'Cho cháu xem chiếc phao với!', gesture: true,
        reply: 'Đây, chú nâng lên cho cháu nhìn rõ. Cháu thấy mấy dải trắng trên nền cam không? Đứng từ xa cũng nhận ra đấy.' },
      { question: 'Thuyền về thì cá được bán ở đâu?',
        reply: 'Thuyền cập ngay cầu này. Sáng sớm, bà con đưa cá với mực lên dưới mái lán để bán. Còn bác ngồi câu thì ở đầu cầu phía đông.' },
    ],
  },
};

// Chỉ lưu vị trí ở gần người chơi. Người đi bộ có thể đến gần ngay khi người chơi đứng yên.
export function portSpeaker(person, position) {
  const dialogue = PORT_CONVERSATIONS[person.id];
  return {
    id: person.id, scope: 'vangia', kind: 'npc', dialogue,
    title: dialogue.speaker, actionLabel: 'Trò chuyện với ' + dialogue.speaker.toLowerCase(),
    portrait: person.portrait, position: [position.x, position.y, position.z],
    radius: person.radius, facing: person.facing ?? 0,
  };
}

export function withinReach([x,eye,z], [px,y,pz], radius) {
  return Math.abs(eye - 1.4 - y) < 1.1 && Math.hypot(px - x, pz - z) <= radius;
}

// Góc nhìn và người nói cùng dùng một hướng, kể cả khi người chơi đứng sát nhân vật.
export function faceVisitor([px,,pz], [x,,z], fallback) {
  return Math.hypot(px-x,pz-z) < .2 ? fallback : Math.atan2(px-x,pz-z);
}

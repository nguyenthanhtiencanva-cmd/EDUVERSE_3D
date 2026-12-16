import React from 'react';
import { ChevronRight, MapPin, X } from 'lucide-react';
import { useStore } from '../store/useStore';
import { TourDialog } from './TourDialog';
import './PortConversation.css';
import { SoundButton } from '../world/vangia/PortAudio';

export function PortConversation({ item, onClose }) {
  const reply = useStore(state => state.replyToSpeaker);
  const { speaker, place, greeting, choices } = item.dialogue;
  return <TourDialog className="vg-conversation" label={speaker} onDismiss={onClose}>
    <header>
      <img src={item.portrait} alt="" />
      <div>
        <h2>{speaker}</h2>
        <p><MapPin size={13} aria-hidden="true" />{place}</p>
      </div>
      <button type="button" onClick={onClose} title="Kết thúc trò chuyện (E / Esc)">
        Tạm biệt <X size={16} aria-hidden="true" />
      </button>
    </header>
    <p role="status" aria-live="polite" aria-atomic="true">{item.answer?.reply ?? greeting}</p>
    <SoundButton dialog/>
    <div role="group" aria-label="Chọn lời đáp">
      {choices.map((choice,index) => <button type="button" key={choice.question}
        aria-pressed={choice === item.answer} onClick={() => reply(index)}>
        {choice.question}
        <ChevronRight size={17} aria-hidden="true" />
      </button>)}
    </div>
  </TourDialog>;
}

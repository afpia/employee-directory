import { Brand, Icon } from './Icon';

export function AuthStory() {
  return (
    <section className="auth-story">
      <Brand />
      <div className="story-copy">
        <span className="eyebrow">ЛЮДИ, С КОТОРЫМИ ВЫ РАБОТАЕТЕ</span>
        <h1>
          Хорошая работа
          <br />
          начинается
          <br />с команды<span>.</span>
        </h1>
        <p>
          Все коллеги, должности и отделы —<br />в одном простом справочнике.
        </p>

        <div className="story-illustration" aria-hidden="true">
          <div className="illustration-line">
            <i className="mock-avatar purple">АК</i>
            <div>
              <b />
              <span />
            </div>

            <em />
          </div>

          <div className="illustration-line">
            <i className="mock-avatar peach">МД</i>
            <div>
              <b />
              <span />
            </div>

            <em />
          </div>

          <div className="illustration-line">
            <i className="mock-avatar green">ЕС</i>
            <div>
              <b />
              <span />
            </div>

            <em />
          </div>

          <div className="illustration-check">
            <Icon name="check" size={17} /> Все на своих местах
          </div>
        </div>
      </div>

      <p className="story-footer">Меньше поисков. Больше совместной работы.</p>
    </section>
  );
}

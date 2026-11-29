import { type I18n } from '@lingui/core';
import { MainText } from 'src/components/MainText';
import { SubTitle } from 'src/components/SubTitle';

type WhatIsClicksyProps = {
  i18n: I18n;
};

export const WhatIsClicksy = ({ i18n }: WhatIsClicksyProps) => {
  return (
    <>
      <SubTitle value={i18n._('What is clicksy.ai?')} />
      <MainText>
        {i18n._(
          'clicksy.ai brings your leads, WhatsApp chats, calls and deals into one window, so no enquiry goes cold.',
        )}
      </MainText>
    </>
  );
};

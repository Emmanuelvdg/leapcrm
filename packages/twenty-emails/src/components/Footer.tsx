import { type I18n } from '@lingui/core';
import { Column, Container, Row } from 'react-email';
import { Link } from 'src/components/Link';
import { ShadowText } from 'src/components/ShadowText';

const footerContainerStyle = {
  marginTop: '12px',
};

type FooterProps = {
  i18n: I18n;
};

export const Footer = ({ i18n }: FooterProps) => {
  return (
    <Container style={footerContainerStyle}>
      <Row>
        <Column>
          <ShadowText>
            <Link
              href="https://theleapcrm.com/"
              value={i18n._('Website')}
              aria-label={i18n._("Visit clicksy.ai's website")}
            />
          </ShadowText>
        </Column>
        <Column>
          <ShadowText>
            <Link
              href="https://docs.theleapcrm.com/getting-started/introduction"
              value={i18n._('User guide')}
              aria-label={i18n._("Read clicksy.ai's user guide")}
            />
          </ShadowText>
        </Column>
        <Column>
          <ShadowText>
            <Link
              href="https://docs.theleapcrm.com/"
              value={i18n._('Developers')}
              aria-label={i18n._("Visit clicksy.ai's developer documentation")}
            />
          </ShadowText>
        </Column>
      </Row>
      <ShadowText>{i18n._('clicksy.ai')}</ShadowText>
    </Container>
  );
};

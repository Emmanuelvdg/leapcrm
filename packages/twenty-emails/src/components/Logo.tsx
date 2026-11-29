import { Img } from 'react-email';

const logoStyle = {
  marginBottom: '40px',
};

export const Logo = () => {
  return (
    <Img
      src="https://leapcrm.tech/images/branding/clicksy-wordmark.png"
      alt="clicksy.ai logo"
      width="127"
      height="32"
      style={logoStyle}
    />
  );
};

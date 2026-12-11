import { SvgIcon, type SvgIconProps } from '@mui/material';

/**
 * The Linkpost fingerpost mark, in the current text colour. Source artwork: docs/brand/.
 * Paths are the mark from linkpost-logo.svg, cropped by the viewBox.
 */
export function LogoMark(props: SvgIconProps) {
  return (
    <SvgIcon viewBox="252 111 148 141" {...props}>
      <path d="M319.5 115c0-2 1-3 3-3h6c2 0 3 1 3 3v133c0 2-1 3-3 3h-6c-2 0-3-1-3-3z" />
      <path d="M323.5 127c0-2 1-3 3-3h49c1.33 0 2.67.67 4 2l17 12c2 1.33 2 2.67 0 4l-17 12c-1.33 1.33-2.67 2-4 2h-49c-2 0-3-1-3-3z" />
      <path d="M327.5 172c0-2-1-3-3-3h-49c-1.33 0-2.67.67-4 2l-17 12c-2 1.33-2 2.67 0 4l17 12c1.33 1.33 2.67 2 4 2h49c2 0 3-1 3-3z" />
      <path d="M323.5 217c0-2 1-3 3-3h49c1.33 0 2.67.67 4 2l17 12c2 1.33 2 2.67 0 4l-17 12c-1.33 1.33-2.67 2-4 2h-49c-2 0-3-1-3-3z" />
    </SvgIcon>
  );
}

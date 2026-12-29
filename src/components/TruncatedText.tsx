import { Box, Tooltip, Typography, type TypographyProps } from '@mui/material';

/** Single-line text with ellipsis; the full value is available in a Tooltip. */
export default function TruncatedText({ text, ...rest }: { text: string } & TypographyProps) {
  return (
    <Tooltip title={text} enterDelay={400} placement="top-start">
      <Box component="span" sx={{ display: 'block', minWidth: 0 }}>
        <Typography variant="body2" noWrap {...rest}>
          {text}
        </Typography>
      </Box>
    </Tooltip>
  );
}

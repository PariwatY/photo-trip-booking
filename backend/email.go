package main

import (
	"crypto/tls"
	"fmt"
	"net/smtp"
	"os"
	"strings"
)

func sendOTPEmail(toEmail, otp, otpRef string) error {
	host := os.Getenv("SMTP_HOST")
	port := os.Getenv("SMTP_PORT")
	user := os.Getenv("SMTP_USER")
	pass := os.Getenv("SMTP_PASS")
	from := os.Getenv("SMTP_FROM")

	if host == "" || port == "" || user == "" || pass == "" || from == "" {
		// In development, just log the OTP
		fmt.Printf("[OTP] To: %s  Ref: %s  Code: %s\n", toEmail, otpRef, otp)
		return nil
	}

	subject := "รหัส OTP สำหรับเข้าสู่ระบบ GirlTrip"
	body := fmt.Sprintf(`สวัสดี,

รหัส OTP ของคุณสำหรับเข้าสู่ระบบ GirlTrip คือ:

    %s

รหัสอ้างอิง (Ref): %s

รหัสนี้มีอายุ 10 นาที กรุณาอย่าแชร์รหัสนี้กับผู้อื่น

หากคุณไม่ได้พยายามเข้าสู่ระบบ กรุณาเพิกเฉยต่ออีเมลนี้

ขอบคุณ,
ทีม GirlTrip`, otp, otpRef)

	msg := "From: " + from + "\r\n" +
		"To: " + toEmail + "\r\n" +
		"Subject: " + subject + "\r\n" +
		"MIME-version: 1.0\r\n" +
		"Content-Type: text/plain; charset=\"UTF-8\"\r\n" +
		"\r\n" + body

	addr := host + ":" + port
	auth := smtp.PlainAuth("", user, pass, host)

	// TLS (port 465)
	if port == "465" {
		tlsCfg := &tls.Config{ServerName: host}
		conn, err := tls.Dial("tcp", addr, tlsCfg)
		if err != nil {
			return fmt.Errorf("smtp tls dial: %w", err)
		}
		defer conn.Close()
		c, err := smtp.NewClient(conn, host)
		if err != nil {
			return fmt.Errorf("smtp new client: %w", err)
		}
		if err = c.Auth(auth); err != nil {
			return fmt.Errorf("smtp auth: %w", err)
		}
		if err = c.Mail(from); err != nil {
			return fmt.Errorf("smtp mail: %w", err)
		}
		if err = c.Rcpt(toEmail); err != nil {
			return fmt.Errorf("smtp rcpt: %w", err)
		}
		wc, err := c.Data()
		if err != nil {
			return fmt.Errorf("smtp data: %w", err)
		}
		_, err = strings.NewReader(msg).WriteTo(wc)
		if err != nil {
			return fmt.Errorf("smtp write: %w", err)
		}
		return wc.Close()
	}

	// STARTTLS (port 587 / 25)
	return smtp.SendMail(addr, auth, from, []string{toEmail}, []byte(msg))
}

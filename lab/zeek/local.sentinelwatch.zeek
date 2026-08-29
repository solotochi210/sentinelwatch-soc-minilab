##! SentinelWatch Zeek policy
##! Load from local.zeek:  @load ./local.sentinelwatch
##!
##! Uses the official brute-force detector, not a hand-rolled SSH parser:
##! https://docs.zeek.org/en/current/scripts/policy/protocols/ssh/detect-bruteforcing.zeek.html
##!
##! Default SSH::password_guesses_limit is 30. Home-lab threshold is 8.
##! Verify the @load path on your Zeek version (zeek -N).

@load policy/protocols/ssh/detect-bruteforcing

redef SSH::password_guesses_limit = 8.0;
redef SSH::guessing_timeout = 10 mins;

# Keep notices in notice.log; do not email from a lab box by default.
hook Notice::policy(n: Notice::Info)
{
	if ( n$note == SSH::Password_Guessing )
	{
		add n$actions[Notice::ACTION_LOG];
	}
}
